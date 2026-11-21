import HealthKit
import SwiftUI

@main
struct HypertrophyIQWatchApp: App {
    @StateObject private var workout = StrengthWorkout()

    var body: some Scene {
        WindowGroup {
            WorkoutView()
                .environmentObject(workout)
        }
    }
}

@MainActor
final class StrengthWorkout: NSObject, ObservableObject {
    @Published private(set) var phase: Phase = .ready
    @Published private(set) var heartRate: Double?
    @Published private(set) var energyKilocalories: Double?
    @Published private(set) var startedAt: Date?
    @Published private(set) var message: String?

    enum Phase: Equatable { case ready, preparing, running, paused, saving, saveFailed, saved }

    private let healthStore = HKHealthStore()
    private var session: HKWorkoutSession?
    private var builder: HKLiveWorkoutBuilder?
    private var endingAt: Date?
    private var collectionEnded = false

    func start() {
        guard phase == .ready || phase == .saved else { return }
        guard HKHealthStore.isHealthDataAvailable() else {
            message = "Apple Health is unavailable on this Watch."
            return
        }
        phase = .preparing
        message = nil
        let workoutType = HKObjectType.workoutType()
        let heartType = HKQuantityType.quantityType(forIdentifier: .heartRate)!
        let energyType = HKQuantityType.quantityType(forIdentifier: .activeEnergyBurned)!
        healthStore.requestAuthorization(toShare: [workoutType], read: [heartType, energyType]) { [weak self] _, error in
            Task { @MainActor in
                guard let self else { return }
                if let error { self.fail("Apple Health permission failed: \(error.localizedDescription)"); return }
                guard self.healthStore.authorizationStatus(for: workoutType) == .sharingAuthorized else {
                    self.fail("Allow workout saving in Apple Health to start a workout.")
                    return
                }
                self.begin()
            }
        }
    }

    private func begin() {
        let configuration = HKWorkoutConfiguration()
        configuration.activityType = .traditionalStrengthTraining
        configuration.locationType = .indoor
        do {
            let session = try HKWorkoutSession(healthStore: healthStore, configuration: configuration)
            let builder = session.associatedWorkoutBuilder()
            session.delegate = self
            builder.delegate = self
            builder.dataSource = HKLiveWorkoutDataSource(healthStore: healthStore, workoutConfiguration: configuration)
            self.session = session
            self.builder = builder
            let start = Date()
            startedAt = start
            session.startActivity(with: start)
            builder.beginCollection(withStart: start) { [weak self] success, error in
                Task { @MainActor in
                    guard let self else { return }
                    if success { self.phase = .running }
                    else { self.session?.end(); self.fail(error?.localizedDescription ?? "Workout could not start.") }
                }
            }
        } catch {
            fail("Workout could not start: \(error.localizedDescription)")
        }
    }

    func pause() {
        guard phase == .running else { return }
        session?.pause()
    }

    func resume() {
        guard phase == .paused else { return }
        session?.resume()
    }

    func finish() {
        guard phase == .running || phase == .paused || phase == .saveFailed,
              let session, let builder else { return }
        phase = .saving
        if endingAt == nil {
            endingAt = Date()
            session.end()
        }
        guard let end = endingAt else { return }
        if collectionEnded { save(builder); return }
        builder.endCollection(withEnd: end) { [weak self] success, error in
            guard success else {
                Task { @MainActor in self?.saveFailed(error?.localizedDescription ?? "Workout could not be saved. Retry save.") }
                return
            }
            Task { @MainActor in
                self?.collectionEnded = true
                self?.save(builder)
            }
        }
    }

    private func save(_ builder: HKLiveWorkoutBuilder) {
        builder.finishWorkout { [weak self] workout, error in
                Task { @MainActor in
                    guard let self else { return }
                    if workout != nil {
                        self.phase = .saved
                        self.message = "Saved to Apple Health. Import on iPhone to see it in HypertrophyIQ."
                        self.session = nil
                        self.builder = nil
                        self.endingAt = nil
                        self.collectionEnded = false
                    } else {
                        self.saveFailed(error?.localizedDescription ?? "Apple Health could not save this workout. Retry save.")
                    }
                }
        }
    }

    private func saveFailed(_ text: String) {
        message = text
        phase = .saveFailed
    }

    private func fail(_ text: String) {
        message = text
        phase = .ready
    }
}

extension StrengthWorkout: HKWorkoutSessionDelegate, HKLiveWorkoutBuilderDelegate {
    nonisolated func workoutSession(_ workoutSession: HKWorkoutSession, didChangeTo toState: HKWorkoutSessionState,
                                    from fromState: HKWorkoutSessionState, date: Date) {
        Task { @MainActor in
            if toState == .paused && self.phase != .saving && self.phase != .saveFailed { self.phase = .paused }
            if toState == .running && self.phase != .saving && self.phase != .saveFailed { self.phase = .running }
        }
    }

    nonisolated func workoutSession(_ workoutSession: HKWorkoutSession, didFailWithError error: Error) {
        Task { @MainActor in
            if self.endingAt != nil { self.saveFailed("Workout save needs attention: \(error.localizedDescription)") }
            else { self.fail("Workout stopped: \(error.localizedDescription)") }
        }
    }

    nonisolated func workoutBuilderDidCollectEvent(_ workoutBuilder: HKLiveWorkoutBuilder) {}

    nonisolated func workoutBuilder(_ workoutBuilder: HKLiveWorkoutBuilder, didCollectDataOf collectedTypes: Set<HKSampleType>) {
        Task { @MainActor in
            if let type = HKQuantityType.quantityType(forIdentifier: .heartRate), collectedTypes.contains(type),
               let value = workoutBuilder.statistics(for: type)?.mostRecentQuantity() {
                self.heartRate = value.doubleValue(for: HKUnit.count().unitDivided(by: .minute()))
            }
            if let type = HKQuantityType.quantityType(forIdentifier: .activeEnergyBurned), collectedTypes.contains(type),
               let value = workoutBuilder.statistics(for: type)?.sumQuantity() {
                self.energyKilocalories = value.doubleValue(for: .kilocalorie())
            }
        }
    }
}

private struct WorkoutView: View {
    @EnvironmentObject private var workout: StrengthWorkout
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                Text("Strength workout").font(.headline)
                switch workout.phase {
                case .ready, .saved:
                    Text(workout.phase == .saved ? "Workout saved" : "Ready when you are")
                        .foregroundStyle(.secondary)
                    Button("Start workout") { workout.start() }
                case .preparing:
                    ProgressView("Preparing workout")
                case .running, .paused:
                    if let start = workout.startedAt {
                        HStack {
                            Text("Duration")
                            Text(start, style: .timer).font(.title2.monospacedDigit())
                        }
                    }
                    Text(workout.heartRate.map { "Heart rate \(Int($0.rounded())) beats per minute" } ?? "Heart rate unavailable")
                    Text(workout.energyKilocalories.map { "Energy \(Int($0.rounded())) kilocalories" } ?? "Energy unavailable")
                    Button(workout.phase == .paused ? "Resume workout" : "Pause workout") {
                        workout.phase == .paused ? workout.resume() : workout.pause()
                    }
                    Button("Finish workout") { workout.finish() }
                        .tint(.red)
                case .saving:
                    ProgressView("Saving workout")
                case .saveFailed:
                    Text("Workout not confirmed saved").foregroundStyle(.secondary)
                    Button("Retry save") { workout.finish() }
                }
                if let message = workout.message { Text(message).font(.footnote) }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding()
        }
        .accessibilityElement(children: .contain)
        .animation(reduceMotion ? nil : .easeOut(duration: 0.2), value: workout.phase)
    }
}
