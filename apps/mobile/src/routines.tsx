import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, View } from 'react-native';
import { Button, Card, Copy, Heading, useLocalData } from './ui';
import { deleteRoutine, readRoutines, startRoutineWorkout } from './workouts';

export function Routines({ day, active, unavailable }: { day: string; active: boolean; unavailable: boolean }) {
  const router = useRouter();
  const { data, failed, refresh } = useLocalData(readRoutines);
  const [page, setPage] = useState(0);
  const currentPage = Math.min(page, Math.max(0, Math.ceil((data?.length ?? 0) / 12) - 1));
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  function start(id: string) {
    try {
      const workoutId = startRoutineWorkout(id, day);
      router.navigate({ pathname: '/workout', params: { id: workoutId } });
    } catch { setError('Couldn’t start this routine. Your saved workouts are unchanged. Try again.'); }
  }
  function remove(id: string) {
    const perform = () => {
      try { deleteRoutine(id); refresh(); setError(''); setStatus('Routine removed. Your workouts are unchanged.'); }
      catch { setError('Couldn’t remove this routine. Try again.'); }
    };
    const message = 'This removes the saved routine. Workouts you started from it will stay in your journal.';
    if (Platform.OS === 'web') { if (window.confirm('Remove routine?\n\n' + message)) perform(); }
    else Alert.alert('Remove routine?', message, [{ text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: perform }]);
  }
  return <View style={{ gap: 10 }}>
    <Heading>Your routines</Heading>
    <Copy>Reuse the exercise order from a finished workout. Each new session starts with empty sets.</Copy>
    {active ? <Copy>Resume or finish your active workout before starting a routine.</Copy> : null}
    {error ? <Copy alert>{error}</Copy> : null}
    {status ? <Copy status>{status}</Copy> : null}
    {failed ? <><Copy alert>Your routines couldn’t open. Saved data has been kept.</Copy><Button label="Retry routines" onPress={refresh} /></> :
      !data ? <Copy>Opening routines…</Copy> : data.length === 0 ?
        <Copy>Open a finished workout and choose Save as routine to keep its exercises here.</Copy> :
        data.slice(currentPage * 12, currentPage * 12 + 12).map(routine => <Card key={routine.id}>
          <Heading preserveCase>{routine.name}</Heading>
          <Copy>{routine.exercises.join(' · ')}</Copy>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Button label="Start routine" icon="add" primary disabled={active || unavailable}
              accessibilityLabel={'Start routine, ' + routine.name} onPress={() => start(routine.id)} />
            <Button label="Edit" icon="edit" quiet accessibilityLabel={'Edit routine, ' + routine.name}
              onPress={() => router.navigate({ pathname: '/routine', params: { id: routine.id } })} />
            <Button label="Remove" quiet accessibilityLabel={'Remove routine, ' + routine.name} onPress={() => remove(routine.id)} />
          </View>
        </Card>)}
    {data && data.length > 12 ? <>
      <Copy status>Page {currentPage + 1} of {Math.ceil(data.length / 12)}</Copy>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button label="Previous routines" disabled={currentPage === 0} onPress={() => setPage(currentPage - 1)} />
        <Button label="Next routines" disabled={(currentPage + 1) * 12 >= data.length} onPress={() => setPage(currentPage + 1)} />
      </View>
    </> : null}
  </View>;
}
