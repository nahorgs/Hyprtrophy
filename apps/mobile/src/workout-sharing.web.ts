export async function cleanupWorkoutExports() { /* Downloads belong to the user, not the app cache. */ }

export async function shareWorkoutExport(json: string) {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  let link: HTMLAnchorElement | undefined;
  try {
    link = document.createElement('a');
    link.href = url;
    link.download = 'hypertrophyiq-workouts.json';
    document.body.appendChild(link);
    link.click();
  } finally {
    try { link?.remove(); }
    finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
}
