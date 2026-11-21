import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { ActivityPanel } from '../src/imported-metrics';
import { WatchMetricsPanel } from '../src/watch-metrics';
import { connectAppleHealth, readAppleHealthDay } from '../src/apple-health';
import { runHealthImport, type ImportProgress } from '../src/health-import-runner';
import { useAccount } from '../src/account-provider';
import { JournalHeader, useDailyJournal, useJournalDay, useWorkoutAction } from '../src/journal';
import { Button, Copy, Page } from '../src/ui';
import { deleteActivity, readHealthActivity, saveActivity, saveGoals, saveHealthActivity } from '../src/workouts';

export default function Activity() {
  const { day, selectDay } = useJournalDay();
  const { metric } = useLocalSearchParams<{ metric?: string }>();
  const { state: account } = useAccount();
  const ownerId = account.phase === 'signed-in' || account.phase === 'offline' ? account.user?.id : undefined;
  const ownerRef = useRef(ownerId);
  ownerRef.current = ownerId;
  const dayRef = useRef(day);
  dayRef.current = day;
  const importing = useRef(false);
  const cancelled = useRef(false);
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState('');
  const [importMessage, setImportMessage] = useState('');
  useEffect(() => { setImportMessage(''); setProgress(''); }, [day, ownerId]);
  useEffect(() => () => { cancelled.current = true; }, []);
  const detail = metric === 'steps' || metric === 'calories' || metric === 'time' || metric === 'goals' ? metric : undefined;
  const { data, failed, refresh, activity, manualActivity, goals, watch, watchDetails, healthWeek, healthCheckedAt } = useDailyJournal(day, false, true);
  const { action, error } = useWorkoutAction(day, Boolean(data?.active), Boolean(data) && !failed);
  async function importHealth(count: number) {
    if (!ownerId || importing.current || failed) return;
    importing.current = true;
    cancelled.current = false;
    setPending(true);
    setImportMessage('');
    let progressSoFar: ImportProgress | undefined;
    try {
      const result = await runHealthImport(ownerId, day, count, {
        connect: connectAppleHealth, read: readAppleHealthDay, existing: readHealthActivity, save: saveHealthActivity,
        shouldStop: () => cancelled.current || ownerRef.current !== ownerId || dayRef.current !== day,
        onProgress: current => { progressSoFar = current; setProgress(`Checked ${current.checked} of ${current.total} days · ${current.saved} saved`); },
        now: () => new Date().toISOString(),
      });
      setImportMessage(`${result.stopped ? 'Import paused' : 'Import complete'}: ${result.saved} days saved, ${result.skipped} already saved, ${result.noData} days with no readable data${result.partial ? `, ${result.partial} days with retained or unavailable fields` : ''}. Manual activity entries still take priority.`);
    } catch (cause) {
      const safe = cause instanceof Error && (/^(Apple Health|Choose a valid date|Invalid Apple Health)/.test(cause.message));
      setImportMessage(`${safe ? cause.message : 'Apple Health import failed.'} ${progressSoFar?.saved ?? 0} days saved before stopping; earlier records were kept. Retry the range to fill remaining dates.`);
    } finally { importing.current = false; setPending(false); refresh(); }
  }
  return (
    <Page tab="activity" day={day} action={action}>
      <JournalHeader title="Activity" day={day} onSelectDay={selectDay} />
      {failed ? <><Copy alert>Couldn’t open your local data.</Copy><Button label="Retry" onPress={refresh} /></> : null}
      {error ? <Copy alert>Couldn’t open a workout. Try again.</Copy> : null}
      {Platform.OS === 'ios' ? <>
        <Copy>Connect to Apple Health to import activity, heart, sleep, standing, stairs and blood oxygen readings. History import ends on the date above and skips dates already saved; use Import selected day to refresh one date. Saved manual activity values take priority.</Copy>
        <Button label="Import selected day" disabled={!ownerId || failed || pending} onPress={() => { void importHealth(1); }} />
        <Button label="Import previous 30 days" disabled={!ownerId || failed || pending} onPress={() => { void importHealth(30); }} />
        <Button label="Import previous 365 days" disabled={!ownerId || failed || pending} onPress={() => { void importHealth(365); }} />
        {pending ? <Button label="Pause after this day" onPress={() => { cancelled.current = true; }} /> : null}
        {!ownerId && <Copy>Sign in to link imported readings to your account on this device.</Copy>}
      </> : <Copy>Apple Health import is available in an installed iPhone build.</Copy>}
      {progress ? <Copy status>{progress}</Copy> : null}
      {importMessage ? <Copy status>{importMessage}</Copy> : null}
      <ActivityPanel key={day + (detail ?? '')} activity={activity} manualActivity={manualActivity} goals={goals}
        goalsUnavailable={failed || !data}
        initialDetail={detail} onSaveGoals={targets => { saveGoals(targets); refresh(); }}
        onSaveActivity={readings => { saveActivity(day, readings); refresh(); }}
        onDeleteActivity={() => { deleteActivity(day); refresh(); }} />
      {Platform.OS === 'ios' ? <WatchMetricsPanel day={day} watch={watch} details={watchDetails} history={healthWeek} checkedAt={healthCheckedAt} /> : null}
    </Page>
  );
}
