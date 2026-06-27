// Lecture Notes Vault Service
import { db, ref, set, remove } from '../config/firebase.js';

export async function addLectureDB(data) {
  const id = 'lec_' + Date.now();
  await set(ref(db, 'lectures/' + id), data);
}

export async function removeLectureDB(id) {
  await remove(ref(db, 'lectures/' + id));
}
