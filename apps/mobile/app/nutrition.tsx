import { useLocalSearchParams, useRouter } from 'expo-router';
import { NutritionPanel } from '../src/imported-metrics';
import { JournalHeader, useDailyJournal, useJournalDay, useWorkoutAction } from '../src/journal';
import { Button, Card, Copy, Heading, Page } from '../src/ui';
import { saveMacros } from '../src/workouts';

export default function Nutrition() {
  const router = useRouter();
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const { day, selectDay } = useJournalDay();
  const { data, failed, refresh, nutrition, goals, exampleGoals } = useDailyJournal(day);
  const { action, error } = useWorkoutAction(day, Boolean(data?.active), Boolean(data) && !failed);
  return (
    <Page tab="nutrition" day={day} action={action}>
      <JournalHeader title="Nutrition" day={day} onSelectDay={selectDay} />
      {failed ? <><Copy alert>Couldn’t open your local data.</Copy><Button label="Retry" onPress={refresh} /></> : null}
      {error ? <Copy alert>Couldn’t open a workout. Try again.</Copy> : null}
      {data?.day === day && <NutritionPanel key={day} nutrition={nutrition} goals={goals} exampleGoals={exampleGoals}
        onOpenGoals={() => router.navigate({ pathname: '/activity', params: { day, metric: 'goals' } })}
        initialEditing={edit === 'macros'} onCloseEditor={() => router.setParams({ edit: undefined })}
        onSaveMacros={values => { saveMacros(day, values); refresh(); }} />}
      <Card>
        <Heading>Nutrition targets</Heading>
        <Copy>Daily macro targets apply across dates.</Copy>
        <Button label="Edit goals" icon="target" onPress={() => router.navigate({ pathname: '/activity', params: { day, metric: 'goals' } })} />
      </Card>
    </Page>
  );
}
