import type { Routine } from './workout-model';
import { validateRoutines } from './data-validation';

export class RoutineEditFailure extends Error {
  constructor(public readonly kind: 'invalid' | 'conflict', public readonly field?: 'name' | number) {
    super(kind === 'conflict' ? 'This routine changed or was removed. Your edits are kept. Reload the saved routine before saving again.' :
      field === 'name' ? 'Enter a routine name between 1 and 60 characters.' :
      typeof field === 'number' ? 'Enter an exercise name between 1 and 60 characters.' : 'Keep between 1 and 100 exercises.');
  }
}

// Shared runtime boundary: only a name and ordered exercise names are editable.
export function routineRevision(current: Routine | undefined, expectedVersion: unknown, input: unknown): Routine {
  if (!Number.isSafeInteger(expectedVersion) || (expectedVersion as number) < 1) throw new RoutineEditFailure('invalid');
  if (!current || current.version !== expectedVersion) throw new RoutineEditFailure('conflict');
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some(key => !['name', 'exercises'].includes(key))) throw new RoutineEditFailure('invalid');
  const { name, exercises } = input as Record<string, unknown>;
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 60 || /[\u0000-\u001f\u007f]/.test(name)) {
    throw new RoutineEditFailure('invalid', 'name');
  }
  if (!Array.isArray(exercises) || exercises.length < 1 || exercises.length > 100) throw new RoutineEditFailure('invalid');
  const names = Array.from(exercises, (value: unknown, index: number) => {
    if (typeof value !== 'string' || !value.trim() || value.trim().length > 60 || /[\u0000-\u001f\u007f]/.test(value)) {
      throw new RoutineEditFailure('invalid', index);
    }
    return value.trim();
  });
  if (name.trim() === current.name && names.length === current.exercises.length && names.every((value, i) => value === current.exercises[i])) {
    return current;
  }
  const next = { id: current.id, version: current.version + 1, name: name.trim(), exercises: names };
  validateRoutines([next]);
  return next;
}
