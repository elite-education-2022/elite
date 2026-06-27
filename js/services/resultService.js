// Result Management Service
import { db, ref, set, remove } from '../config/firebase.js';

export function getGrade(pct) {
  if (pct >= 90) return { g: 'A+', c: 'badge-a' };
  if (pct >= 80) return { g: 'A',  c: 'badge-a' };
  if (pct >= 70) return { g: 'B+', c: 'badge-b' };
  if (pct >= 60) return { g: 'B',  c: 'badge-b' };
  if (pct >= 50) return { g: 'C',  c: 'badge-c' };
  if (pct >= 35) return { g: 'D',  c: 'badge-d' };
  return { g: 'F', c: 'badge-d' };
}

export async function saveResult(id, data) {
  await set(ref(db, 'results/' + id), data);
}

export async function deleteResultDB(id) {
  await remove(ref(db, 'results/' + id));
}

export async function saveBulkMarksDB(entries) {
  for (const e of entries) {
    await set(ref(db, 'portalMarks/' + e.id), e.data);
  }
}
