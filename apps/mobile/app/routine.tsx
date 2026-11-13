import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Button, Copy, Page, Title } from '../src/ui';
import { readRoutines } from '../src/workouts';
import type { Routine } from '../src/workout-model';
import { RoutineEditor } from '../src/routine-editor';

export default function RoutineScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const safeId = typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id) ? id : undefined;
  return <RoutineLoader key={safeId} id={safeId} />;
}

function RoutineLoader({ id }: { id?: string }) {
  const router = useRouter();
  const [routine, setRoutine] = useState<Routine | null>();
  const [failed, setFailed] = useState(false);
  function load() {
    try { setRoutine(id ? readRoutines().find(item => item.id === id) ?? null : null); setFailed(false); }
    catch { setFailed(true); }
  }
  // Retain the initial editor while offscreen. External changes are checked on save
  // or explicit reload, never by replacing an in-memory edit on focus.
  useEffect(load, []);
  if (routine) return <RoutineEditor initial={routine} />;
  return <Page>
    <Button label="Back to workouts" quiet onPress={() => router.canGoBack() ? router.back() : router.replace('/history')} />
    <Title title="Edit routine" />
    {failed ? <><Copy alert>Your routine couldn’t open. Saved data has been kept.</Copy><Button label="Retry routine" onPress={load} /></> :
      routine === undefined ? <Copy>Opening routine…</Copy> : <Copy>This routine could not be found. Your workouts are unchanged.</Copy>}
  </Page>;
}
