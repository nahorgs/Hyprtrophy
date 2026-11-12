export async function cleanupWorkoutExports() { /* Downloads belong to the user, not the app cache. */ }

export async function shareWorkoutExport(json: string) {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const link = document.createElement('a');
  try {
    link.href = url;
    link.download = 'hypertrophyiq-workouts.json';
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
