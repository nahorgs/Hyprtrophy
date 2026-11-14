import { useLocalSearchParams } from 'expo-router';
import { ActivityPanel } from '../src/imported-metrics';
import { JournalHeader, useDailyJournal, useJournalDay, useWorkoutAction } from '../src/journal';
import { Button, Copy, Page } from '../src/ui';
import { deleteActivity, saveActivity, saveGoals } from '../src/workouts';

export default function Activity() {
  const { day, selectDay } = useJournalDay();
  const { metric } = useLocalSearchParams<{ metric?: string }>();
  const detail = metric === 'steps' || metric === 'calories' || metric === 'time' || metric === 'goals' ? metric : undefined;
  const { data, failed, refresh, activity, manualActivity, goals } = useDailyJournal(day);
  const { action, error } = useWorkoutAction(day, Boolean(data?.active), Boolean(data) && !failed);
  return (
    <Page tab="activity" day={day} action={action}>
      <JournalHeader title="Activity" day={day} onSelectDay={selectDay} />
      {failed ? <><Copy alert>Couldn’t open your local data.</Copy><Button label="Retry" onPress={refresh} /></> : null}
      {error ? <Copy alert>Couldn’t open a workout. Try again.</Copy> : null}
      <ActivityPanel key={day + (detail ?? '')} activity={activity} manualActivity={manualActivity} goals={goals}
        goalsUnavailable={failed || !data}
        initialDetail={detail} onSaveGoals={targets => { saveGoals(targets); refresh(); }}
        onSaveActivity={readings => { saveActivity(day, readings); refresh(); }}
        onDeleteActivity={() => { deleteActivity(day); refresh(); }} />
    </Page>
  );
}
