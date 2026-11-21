import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { cleanExerciseName, isPastOrToday, localDay, type ExerciseLog, type SetLog, type Workout, type WorkoutSummary } from './workout-model';
import type { DailyGoals, MacroTotals, ManualActivity } from './health-model';
import { validateActivity, validateGoals, validateMacros, validateSet, validateWorkouts, validateRoutines } from './data-validation';
import { validateWeightUnit, workoutExport, type WeightUnit, type Routine, type PreviousExercise, type ExerciseHistoryEntry } from './workout-model';
import { routineRevision } from './routine-edit-model';
import { MAX_PROGRESS_SETS, progressRange, summarizeExerciseProgress, type ProgressDays, type ProgressSet } from './exercise-progress-model';
import { historyWeeks, validateHistoryPage, type HistoryPage, type TrainingStats } from './history-model';
import { validateHealthSnapshot, type HealthSnapshot } from './health-import-model';
export { displayDay, localDay, parseSet, poundsText, type ExerciseLog, type SetLog } from './workout-model';

const schema = `
  CREATE TABLE workout_sessions (
    id TEXT PRIMARY KEY NOT NULL,
    day TEXT NOT NULL,
    started_at TEXT NOT NULL,
    completed_at TEXT
  );
  CREATE UNIQUE INDEX one_active_workout ON workout_sessions ((1)) WHERE completed_at IS NULL;
  CREATE TABLE session_exercises (
    id TEXT PRIMARY KEY NOT NULL,
    workout_id TEXT NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 60),
    position INTEGER NOT NULL,
    UNIQUE (workout_id, position)
  );
  CREATE TABLE set_logs (
    exercise_id TEXT NOT NULL REFERENCES session_exercises(id) ON DELETE CASCADE,
    position INTEGER NOT NULL CHECK (position > 0),
    reps INTEGER NOT NULL CHECK (reps > 0),
    load_grams INTEGER CHECK (load_grams >= 0),
    PRIMARY KEY (exercise_id, position)
  );
  PRAGMA user_version = 1;
`;

let connection: SQLiteDatabase | undefined;

function database() {
  if (connection) return connection;
  const db = openDatabaseSync('hypertrophyiq.db');
  try {
    db.execSync('PRAGMA foreign_keys = ON');
    db.withTransactionSync(() => {
      const version = db.getFirstSync<{ user_version: number }>('PRAGMA user_version')?.user_version;
      if (version === 0) db.execSync(schema);
      if (version === 0 || version === 1) {
        db.execSync(`
          CREATE TABLE daily_macros (day TEXT PRIMARY KEY NOT NULL, readings TEXT NOT NULL);
          CREATE TABLE daily_goals (id INTEGER PRIMARY KEY CHECK (id = 1), targets TEXT NOT NULL);
          PRAGMA user_version = 2;
        `);
      } else if (version !== 2 && version !== 3 && version !== 4 && version !== 5 && version !== 6) throw new Error('Unsupported workout database version');
      if (version === 0 || version === 1 || version === 2) {
        db.execSync(`
          ALTER TABLE set_logs ADD COLUMN set_id TEXT;
          ALTER TABLE set_logs ADD COLUMN rir INTEGER CHECK (rir >= 0);
          ALTER TABLE set_logs ADD COLUMN logged_at TEXT;
          ALTER TABLE set_logs ADD COLUMN updated_at TEXT;
          UPDATE set_logs SET set_id = lower(hex(randomblob(16)));
          CREATE UNIQUE INDEX stable_set_id ON set_logs(set_id);
          CREATE TABLE workout_preferences (id INTEGER PRIMARY KEY CHECK(id = 1), weight_unit TEXT NOT NULL CHECK(weight_unit IN ('lb', 'kg')));
          PRAGMA user_version = 3;
        `);
      }
      if (version !== 4 && version !== 5 && version !== 6) {
        db.execSync(`
          ALTER TABLE workout_sessions ADD COLUMN template_snapshot TEXT;
          CREATE TABLE workout_routines (id TEXT PRIMARY KEY NOT NULL, payload TEXT NOT NULL);
          PRAGMA user_version = 4;
        `);
      }
      if (version !== 5 && version !== 6) {
        db.execSync(`
          CREATE TABLE daily_activity (day TEXT PRIMARY KEY NOT NULL, readings TEXT NOT NULL);
          PRAGMA user_version = 5;
        `);
      }
      if (version !== 6) {
        db.execSync(`
          CREATE TABLE apple_health_activity (
            owner_id TEXT NOT NULL, day TEXT NOT NULL, readings TEXT NOT NULL, watch TEXT NOT NULL,
            details TEXT NOT NULL DEFAULT '{}',
            imported_at TEXT NOT NULL, PRIMARY KEY (owner_id, day)
          );
          PRAGMA user_version = 6;
        `);
      }
    });
    connection = db;
    return db;
  } catch (error) {
    db.closeSync();
    throw error;
  }
}

export function activeWorkout() {
  return database().getFirstSync<{ id: string; day: string }>(
    'SELECT id, day FROM workout_sessions WHERE completed_at IS NULL'
  );
}

export function activeWorkoutId() {
  return activeWorkout()?.id ?? null;
}

export function startWorkout(day = localDay()) {
  if (!isPastOrToday(day)) throw new Error('Invalid workout date');
  const db = database();
  const now = new Date();
  db.runSync(
    `INSERT INTO workout_sessions (id, day, started_at)
     VALUES (lower(hex(randomblob(16))), ?, ?) ON CONFLICT DO NOTHING`,
    day, now.toISOString()
  );
  const id = activeWorkoutId();
  if (!id) throw new Error('Unable to start workout');
  return id;
}

export function completedWorkouts(day?: string, page?: HistoryPage) {
  validateHistoryPage(page);
  return database().getAllSync<WorkoutSummary>(
    `SELECT w.id, w.day, w.completed_at AS completedAt,
            count(DISTINCT s.exercise_id) AS exerciseCount, count(s.position) AS setCount
     FROM workout_sessions w
     LEFT JOIN session_exercises e ON e.workout_id = w.id
     LEFT JOIN set_logs s ON s.exercise_id = e.id
     WHERE w.completed_at IS NOT NULL ${day === undefined ? '' : 'AND w.day = ?'}
     GROUP BY w.id
     ORDER BY w.day DESC, w.completed_at DESC ${page ? 'LIMIT ? OFFSET ?' : ''}`,
    ...(day === undefined ? [] : [day]), ...(page ? [page.limit, page.offset] : [])
  );
}

export function completedWorkoutCount(day?: string) {
  return database().getFirstSync<{ count: number }>('SELECT count(*) AS count FROM workout_sessions WHERE completed_at IS NOT NULL' + (day ? ' AND day = ?' : ''), ...(day ? [day] : []))!.count;
}
export function trainingStats(endDay: string): TrainingStats {
  const weeks = historyWeeks(endDay);
  const db = database();
  const totals = db.getFirstSync<{ sets: number }>(`SELECT count(*) AS sets FROM set_logs s JOIN session_exercises e ON e.id = s.exercise_id JOIN workout_sessions w ON w.id = e.workout_id WHERE w.completed_at IS NOT NULL`)!;
  const rows = db.getAllSync<{ day: string; count: number; sets: number }>(`SELECT w.day, count(DISTINCT w.id) AS count, count(s.position) AS sets FROM workout_sessions w LEFT JOIN session_exercises e ON e.workout_id = w.id LEFT JOIN set_logs s ON s.exercise_id = e.id WHERE w.completed_at IS NOT NULL AND w.day >= ? AND w.day <= ? GROUP BY w.day`, weeks[0].start, endDay);
  for (const row of rows) for (const week of weeks) if (row.day >= week.start && row.day <= week.end) { week.count += row.count; week.sets += row.sets; }
  return { workouts: completedWorkoutCount(), sets: totals.sets, weeks };
}

export function readWorkout(id: string): Workout | null {
  const db = database();
  const workout = db.getFirstSync<Omit<Workout, 'exercises' | 'template'> & { templateJSON: string | null }>(
    'SELECT id, day, started_at AS startedAt, completed_at AS completedAt, template_snapshot AS templateJSON FROM workout_sessions WHERE id = ?', id
  );
  if (!workout) return null;
  const exercises = db.getAllSync<Omit<ExerciseLog, 'sets'>>(
    'SELECT id, name FROM session_exercises WHERE workout_id = ? ORDER BY position', id
  );
  const sets = db.getAllSync<SetLog & { exerciseId: string }>(
    `SELECT s.exercise_id AS exerciseId, s.position, s.reps, s.load_grams AS loadGrams,
            s.set_id AS id, s.rir, s.logged_at AS loggedAt, s.updated_at AS updatedAt
     FROM set_logs s JOIN session_exercises e ON e.id = s.exercise_id
     WHERE e.workout_id = ? ORDER BY s.position`, id
  );
  const { templateJSON, ...session } = workout;
  const result: Workout = { ...session, template: templateJSON === null ? null : JSON.parse(templateJSON), exercises: exercises.map(exercise => ({
    ...exercise, sets: sets.filter(set => set.exerciseId === exercise.id).map(({ exerciseId, ...set }) => set),
  })) };
  validateWorkouts([result]);
  return result;
}

export function readRoutines(): Routine[] {
  const rows = database().getAllSync<{ id: string; payload: string }>('SELECT id, payload FROM workout_routines ORDER BY rowid');
  const routines: unknown = rows.map(row => JSON.parse(row.payload));
  validateRoutines(routines);
  if (routines.some((routine, index) => routine.id !== rows[index].id)) throw new Error('Invalid routine identity');
  return routines;
}

export function saveRoutineFromWorkout(workoutId: string, name: string, routineId?: string) {
  const db = database();
  let saved: Routine;
  db.withTransactionSync(() => {
    const workout = readWorkout(workoutId);
    if (!workout?.completedAt) throw new Error('Choose a finished workout');
    const routines = readRoutines();
    const existing = routineId ? routines.find(routine => routine.id === routineId) : undefined;
    if (routineId && !existing) throw new Error('Routine not found');
    saved = { id: existing?.id ?? allocateSetId(), version: (existing?.version ?? 0) + 1,
      name: cleanExerciseName(name), exercises: workout.exercises.map(exercise => exercise.name) };
    validateRoutines([saved]);
    db.runSync('INSERT INTO workout_routines VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload', saved.id, JSON.stringify(saved));
  });
  return saved!;
}

export function startRoutineWorkout(routineId: string, day = localDay()) {
  if (!isPastOrToday(day)) throw new Error('Invalid workout date');
  const db = database();
  let id: string;
  db.withTransactionSync(() => {
    const active = activeWorkout();
    if (active) { id = active.id; return; }
    const routine = readRoutines().find(item => item.id === routineId);
    if (!routine) throw new Error('Routine not found');
    id = startWorkout(day);
    db.runSync('UPDATE workout_sessions SET template_snapshot = ? WHERE id = ?',
      JSON.stringify({ id: routine.id, version: routine.version, name: routine.name }), id);
    for (const name of routine.exercises) addExercise(id, name);
  });
  return id!;
}

export function deleteRoutine(id: string) {
  database().runSync('DELETE FROM workout_routines WHERE id = ?', id);
}

export function updateRoutine(id: string, expectedVersion: number, input: unknown): Routine {
  const db = database();
  let saved: Routine;
  db.withTransactionSync(() => {
    const current = readRoutines().find(routine => routine.id === id);
    saved = routineRevision(current, expectedVersion, input);
    if (saved !== current) db.runSync('UPDATE workout_routines SET payload = ? WHERE id = ?', JSON.stringify(saved), id);
  });
  return saved!;
}

export function previousExercise(workoutId: string, name: string): PreviousExercise | null {
  const db = database();
  const row = db.getFirstSync<{ day: string; exerciseId: string }>(
    `SELECT w.day, e.id AS exerciseId FROM workout_sessions w
     JOIN session_exercises e ON e.workout_id = w.id
     WHERE w.completed_at IS NOT NULL AND w.id != ? AND e.name = ?
       AND w.day <= (SELECT day FROM workout_sessions WHERE id = ?)
       AND EXISTS (SELECT 1 FROM set_logs s WHERE s.exercise_id = e.id)
     ORDER BY w.day DESC, w.completed_at DESC, e.position ASC LIMIT 1`,
    workoutId, cleanExerciseName(name), workoutId
  );
  if (!row) return null;
  const sets = db.getAllSync<SetLog>(
    `SELECT position, reps, load_grams AS loadGrams, set_id AS id, rir,
       logged_at AS loggedAt, updated_at AS updatedAt FROM set_logs WHERE exercise_id = ? ORDER BY position`, row.exerciseId);
  for (const set of sets) validateSet(set);
  return { day: row.day, sets };
}

export function loggedExerciseNames(): string[] {
  const rows = database().getAllSync<{ name: string }>(
    `SELECT DISTINCT e.name FROM session_exercises e JOIN workout_sessions w ON w.id = e.workout_id
     WHERE w.completed_at IS NOT NULL AND EXISTS (SELECT 1 FROM set_logs s WHERE s.exercise_id = e.id)`);
  return rows.map(row => cleanExerciseName(row.name)).sort();
}

export function exerciseHistory(name: string): ExerciseHistoryEntry[] {
  const db = database();
  const rows = db.getAllSync<Omit<ExerciseHistoryEntry, 'sets'>>(
    `SELECT w.id AS workoutId, e.id AS exerciseId, w.day FROM workout_sessions w
     JOIN session_exercises e ON e.workout_id = w.id
     WHERE w.completed_at IS NOT NULL AND e.name = ?
       AND EXISTS (SELECT 1 FROM set_logs s WHERE s.exercise_id = e.id)
     ORDER BY w.day DESC, w.completed_at DESC, w.id DESC, e.position ASC LIMIT 10`, cleanExerciseName(name));
  return rows.map(row => {
    const sets = db.getAllSync<SetLog>(
      `SELECT position, reps, load_grams AS loadGrams, set_id AS id, rir,
         logged_at AS loggedAt, updated_at AS updatedAt FROM set_logs WHERE exercise_id = ? ORDER BY position`, row.exerciseId);
    for (const set of sets) validateSet(set);
    return { ...row, sets };
  });
}

export function exerciseProgress(name: string, endDay = localDay(), days: ProgressDays = 28) {
  const cleaned = cleanExerciseName(name);
  const range = progressRange(endDay, days);
  const rows = database().getAllSync<ProgressSet>(
    `SELECT w.id AS workoutId, w.day, s.position, s.reps, s.load_grams AS loadGrams
     FROM workout_sessions w JOIN session_exercises e ON e.workout_id = w.id
     JOIN set_logs s ON s.exercise_id = e.id
     WHERE w.completed_at IS NOT NULL AND e.name = ? AND w.day >= ? AND w.day <= ?
     ORDER BY w.day, w.id, e.position, s.position LIMIT ?`, cleaned, range.startDay, range.endDay, MAX_PROGRESS_SETS + 1);
  return summarizeExerciseProgress(cleaned, endDay, days, rows);
}

export function addExercise(workoutId: string, name: string): ExerciseLog {
  const row = database().getFirstSync<Omit<ExerciseLog, 'sets'>>(
    `INSERT INTO session_exercises (id, workout_id, name, position)
     VALUES (lower(hex(randomblob(16))), ?, ?,
             (SELECT coalesce(max(position), 0) + 1 FROM session_exercises WHERE workout_id = ?))
     RETURNING id, name`,
    workoutId, cleanExerciseName(name), workoutId
  );
  if (!row) throw new Error('Unable to add exercise');
  return { ...row, sets: [] };
}

export function changeWorkoutDay(id: string, day: string) {
  if (!isPastOrToday(day)) throw new Error('Invalid workout date');
  database().runSync('UPDATE workout_sessions SET day = ? WHERE id = ?', day, id);
}

export function renameExercise(workoutId: string, exerciseId: string, name: string) {
  const result = database().runSync(
    'UPDATE session_exercises SET name = ? WHERE id = ? AND workout_id = ?',
    cleanExerciseName(name), exerciseId, workoutId
  );
  if (result.changes === 0) throw new Error('Exercise not found');
}

export function removeEmptyExercise(workoutId: string, exerciseId: string) {
  return database().runSync(
    'DELETE FROM session_exercises WHERE id = ? AND workout_id = ? AND NOT EXISTS (SELECT 1 FROM set_logs WHERE exercise_id = ?)',
    exerciseId, workoutId, exerciseId
  ).changes > 0;
}

export function readMacros(day: string): MacroTotals | undefined {
  const row = database().getFirstSync<{ readings: string }>('SELECT readings FROM daily_macros WHERE day = ?', day);
  return row ? validateMacros(JSON.parse(row.readings)) : undefined;
}

export function readActivity(day: string): ManualActivity | undefined {
  if (!isPastOrToday(day)) throw new Error('Invalid activity date');
  const row = database().getFirstSync<{ readings: string }>('SELECT readings FROM daily_activity WHERE day = ?', day);
  return row ? validateActivity(JSON.parse(row.readings)) : undefined;
}

export function readHealthActivity(ownerId: string, day: string): HealthSnapshot | undefined {
  if (!isPastOrToday(day) || !/^[a-f0-9-]{36}$/i.test(ownerId)) throw new Error('Invalid Apple Health owner or date');
  const row = database().getFirstSync<{ readings: string; watch: string; details: string; imported_at: string }>(
    'SELECT readings, watch, details, imported_at FROM apple_health_activity WHERE owner_id = ? AND day = ?', ownerId, day);
  return row ? validateHealthSnapshot({ ownerId, day, readings: JSON.parse(row.readings),
    watch: JSON.parse(row.watch), details: JSON.parse(row.details), importedAt: row.imported_at }) : undefined;
}

export function readRecentHealthActivity(ownerId: string, day: string, days = 90): HealthSnapshot[] {
  if (!isPastOrToday(day) || !/^[a-f0-9-]{36}$/i.test(ownerId) || !Number.isSafeInteger(days) || days < 1 || days > 90)
    throw new Error('Invalid Apple Health owner, date or range');
  const rows = database().getAllSync<{ day: string; readings: string; watch: string; details: string; imported_at: string }>(
    "SELECT day, readings, watch, details, imported_at FROM apple_health_activity WHERE owner_id = ? AND day <= ? AND day > date(?, '-' || ? || ' days') ORDER BY day DESC", ownerId, day, day, days);
  return rows.map(row => validateHealthSnapshot({ ownerId, day: row.day, readings: JSON.parse(row.readings),
    watch: JSON.parse(row.watch), details: JSON.parse(row.details), importedAt: row.imported_at }));
}

export function readHealthImportStatus(ownerId: string): { days: number; lastCheckedAt?: string } {
  if (!/^[a-f0-9-]{36}$/i.test(ownerId)) throw new Error('Invalid Apple Health owner');
  const row = database().getFirstSync<{ days: number; last_checked: string | null }>(
    'SELECT count(*) AS days, max(imported_at) AS last_checked FROM apple_health_activity WHERE owner_id = ?', ownerId);
  return { days: row?.days ?? 0, lastCheckedAt: row?.last_checked ?? undefined };
}

export function deleteHealthImports(ownerId: string): void {
  if (!/^[a-f0-9-]{36}$/i.test(ownerId)) throw new Error('Invalid Apple Health owner');
  database().runSync('DELETE FROM apple_health_activity WHERE owner_id = ?', ownerId);
}

export function saveHealthActivity(input: HealthSnapshot) {
  const snapshot = validateHealthSnapshot(input);
  database().runSync(`INSERT INTO apple_health_activity (owner_id, day, readings, watch, details, imported_at) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(owner_id, day) DO UPDATE SET readings = excluded.readings, watch = excluded.watch,
      details = excluded.details, imported_at = excluded.imported_at`,
    snapshot.ownerId, snapshot.day, JSON.stringify(snapshot.readings), JSON.stringify(snapshot.watch),
    JSON.stringify(snapshot.details), snapshot.importedAt);
}

export function saveActivity(day: string, readings: ManualActivity) {
  if (!isPastOrToday(day)) throw new Error('Invalid activity date');
  database().runSync(
    'INSERT INTO daily_activity VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET readings = excluded.readings',
    day, JSON.stringify(validateActivity(readings))
  );
}

export function deleteActivity(day: string) {
  if (!isPastOrToday(day)) throw new Error('Invalid activity date');
  database().runSync('DELETE FROM daily_activity WHERE day = ?', day);
}

export function saveMacros(day: string, readings: MacroTotals) {
  if (!isPastOrToday(day)) throw new Error('Invalid nutrition date');
  database().runSync(
    'INSERT INTO daily_macros VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET readings = excluded.readings',
    day, JSON.stringify(validateMacros(readings))
  );
}

export function readGoals(): DailyGoals | undefined {
  const row = database().getFirstSync<{ targets: string }>('SELECT targets FROM daily_goals WHERE id = 1');
  return row ? validateGoals(JSON.parse(row.targets)) : undefined;
}

export function saveGoals(targets: DailyGoals) {
  database().runSync(
    'INSERT INTO daily_goals VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET targets = excluded.targets',
    JSON.stringify(validateGoals(targets))
  );
}

export function saveSet(workoutId: string, exerciseId: string, set: SetLog) {
  validateSet(set);
  const db = database();
  db.withTransactionSync(() => {
    const existing = db.getFirstSync<{ id: string }>(
      'SELECT set_id AS id FROM set_logs WHERE exercise_id = ? AND position = ?', exerciseId, set.position
    );
    if (existing && set.id && existing.id !== set.id) throw new Error('Set identity changed');
    const now = new Date().toISOString();
    const result = db.runSync(
      `INSERT INTO set_logs (exercise_id, position, reps, load_grams, set_id, rir, logged_at, updated_at)
       SELECT id, ?, ?, ?, ?, ?, ?, ? FROM session_exercises WHERE id = ? AND workout_id = ?
       ON CONFLICT(exercise_id, position) DO UPDATE SET reps = excluded.reps,
         load_grams = excluded.load_grams, rir = excluded.rir, updated_at = excluded.updated_at`,
      set.position, set.reps, set.loadGrams, set.id ?? existing?.id ?? allocateSetId(), set.rir ?? null,
      now, now, exerciseId, workoutId
    );
    if (result.changes === 0) throw new Error('Exercise not found');
  });
}

export function allocateSetId() {
  return database().getFirstSync<{ id: string }>('SELECT lower(hex(randomblob(16))) AS id')!.id;
}

export function readWeightUnit(): WeightUnit {
  const row = database().getFirstSync<{ unit: string }>('SELECT weight_unit AS unit FROM workout_preferences WHERE id = 1');
  return row ? validateWeightUnit(row.unit) : 'lb';
}

export function saveWeightUnit(unit: WeightUnit) {
  database().runSync('INSERT INTO workout_preferences VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET weight_unit = excluded.weight_unit', validateWeightUnit(unit));
}

export function exportWorkouts() {
  const db = database();
  let result: ReturnType<typeof workoutExport>;
  db.withTransactionSync(() => {
    const rows = db.getAllSync<{ id: string }>('SELECT id FROM workout_sessions ORDER BY day, started_at');
    result = workoutExport(rows.map(row => readWorkout(row.id)!), readRoutines());
  });
  return result!;
}

export function deleteAllWorkouts() {
  const db = database();
  db.withTransactionSync(() => { db.runSync('DELETE FROM workout_sessions'); });
}

/** Erase every device-owned training record in one SQLite transaction. */
export function eraseAllTrainingData() {
  const db = database();
  db.withTransactionSync(() => {
    // The session foreign keys cascade to exercises and sets.
    for (const table of ['workout_sessions', 'workout_routines', 'daily_activity', 'apple_health_activity',
      'daily_macros', 'daily_goals', 'workout_preferences'] as const) {
      db.runSync(`DELETE FROM ${table}`);
    }
  });
}

export function deleteSet(workoutId: string, exerciseId: string, position: number) {
  const result = database().runSync(
    `DELETE FROM set_logs WHERE exercise_id = ? AND position = ? AND EXISTS (
       SELECT 1 FROM session_exercises e JOIN workout_sessions w ON w.id = e.workout_id
       WHERE e.id = set_logs.exercise_id AND w.id = ? AND (
         w.completed_at IS NULL OR (
           SELECT count(*) FROM set_logs other JOIN session_exercises x ON x.id = other.exercise_id
           WHERE x.workout_id = w.id
         ) > 1
       )
     )`,
    exerciseId, position, workoutId
  );
  return result.changes > 0;
}

export function finishWorkout(id: string) {
  const db = database();
  db.runSync(
    `UPDATE workout_sessions SET completed_at = ?
     WHERE id = ? AND completed_at IS NULL AND EXISTS (
       SELECT 1 FROM session_exercises e JOIN set_logs s ON s.exercise_id = e.id WHERE e.workout_id = ?
     )`,
    new Date().toISOString(), id, id
  );
  return Boolean(db.getFirstSync('SELECT 1 FROM workout_sessions WHERE id = ? AND completed_at IS NOT NULL', id));
}

export function discardDraft(id: string) {
  database().runSync('DELETE FROM workout_sessions WHERE id = ? AND completed_at IS NULL', id);
}

