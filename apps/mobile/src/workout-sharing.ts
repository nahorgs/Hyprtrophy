import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

let sharing = false;
const directory = () => new Directory(Paths.cache, 'hypertrophyiq-exports');

export async function cleanupWorkoutExports() {
  if (sharing) return;
  const folder = directory();
  if (folder.exists) folder.delete();
}

export async function shareWorkoutExport(json: string) {
  if (sharing) throw new Error('An export is already open');
  sharing = true;
  let file: File | undefined;
  try {
    // Cache references can throw too. Always release the guard so retry works.
    const folder = directory();
    if (!await Sharing.isAvailableAsync()) throw new Error('Sharing is unavailable on this device');
    if (folder.exists) folder.delete();
    folder.create({ intermediates: true, idempotent: true });
    file = new File(folder, 'workouts-' + Date.now() + '.json');
    file.create();
    await file.write(json);
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Export workouts' });
  } finally {
    try { if (file?.exists) file.delete(); }
    finally { sharing = false; }
  }
}
