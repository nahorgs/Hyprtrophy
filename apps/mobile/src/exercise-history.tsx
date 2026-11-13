import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { ActionRow, Button, Card, Copy, Field, Heading, useLocalData } from './ui';
import { displayDay, exerciseHistory, loggedExerciseNames, readWeightUnit } from './workouts';
import { weightText } from './workout-model';
import { ExerciseProgressSummary } from './exercise-progress';

export function ExerciseHistory({ day }: { day: string }) {
  const { data: names, failed, refresh } = useLocalData(loggedExerciseNames);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string>();
  const [visible, setVisible] = useState(8);
  const matches = names?.filter(name => name.toLowerCase().includes(query.trim().toLowerCase()));
  return <Card>
    <Heading>Exercise history</Heading>
    <Copy>Revisit your saved sets across finished workouts, on all dates.</Copy>
    {failed ? <><Copy alert>Your exercise history couldn’t open. Saved workouts haven’t been changed.</Copy>
      <Button label="Retry exercise history" quiet onPress={refresh} /></> :
      names === undefined ? <Copy>Opening saved exercises…</Copy> :
      names.length === 0 ? <Copy>Finish a workout with a saved set to see an exercise here.</Copy> :
      <>
        <Field label="Find a saved exercise" placeholder="Search your exercise names" value={query} maxLength={60}
          onChangeText={value => { setQuery(value); setSelected(undefined); setVisible(8); }} />
        <Copy status>{matches?.length} {matches?.length === 1 ? 'exercise' : 'exercises'} found.</Copy>
        {matches?.length ? matches.slice(0, visible).map(name => <View key={name} style={{ gap: 10 }}>
          <ActionRow title={name} expanded={selected === name} trailing={selected === name ? 'Hide' : 'View'}
            label={name + ', exercise history'} onPress={() => setSelected(selected === name ? undefined : name)} />
          {selected === name ? <RecentEntries name={name} day={day} /> : null}
        </View>) :
          <Copy>No saved exercise matches. Try another name.</Copy>}
        {matches && matches.length > visible ? <Button label="Show more exercises" quiet onPress={() => setVisible(count => count + 8)} /> : null}
      </>}
  </Card>;
}

function RecentEntries({ name, day }: { name: string; day: string }) {
  const router = useRouter();
  const read = useCallback(() => ({ entries: exerciseHistory(name), unit: readWeightUnit() }), [name]);
  const { data, failed, refresh } = useLocalData(read);
  return <View style={{ gap: 10 }}>
    <Heading preserveCase>{name}</Heading>
    <ExerciseProgressSummary name={name} day={day} />
    <Copy>Up to 10 most recent entries, newest workout date first. Only this exact exercise name is included.</Copy>
    {failed ? <><Copy alert>These entries or your weight unit couldn’t load. Try again.</Copy>
      <Button label="Retry saved entries" quiet onPress={refresh} /></> :
      data === undefined ? <Copy>Opening saved entries…</Copy> :
      data.entries.length === 0 ? <Copy>No finished workout has saved sets with this name.</Copy> : <>
        <Copy>Recorded reps and load describe performance, not measured muscle growth. RIR means repetitions in reserve.</Copy>
        {data.entries.map((entry, index) => <View key={entry.exerciseId} style={{ gap: 4 }}>
          <ActionRow title={displayDay(entry.day)} detail={entry.sets.length + (entry.sets.length === 1 ? ' saved set' : ' saved sets')}
            label={'Open workout, ' + displayDay(entry.day) + ', ' + name + ', entry ' + (index + 1)}
            onPress={() => router.navigate({ pathname: '/workout', params: { id: entry.workoutId } })} />
          {entry.sets.map(set => <Copy key={set.id ?? set.position}>
            {'Set ' + set.position + ' · ' + set.reps + ' reps · ' +
              (set.loadGrams === null ? 'Load not recorded' : weightText(set.loadGrams, data.unit) + ' ' + data.unit) +
              (set.rir == null ? ' · RIR not recorded' : ' · RIR ' + set.rir)}
          </Copy>)}
        </View>)}
      </>}
  </View>;
}
