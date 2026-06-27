// Student Management Service
import { db, ref, set, remove } from '../config/firebase.js';

export const SUBJECTS = {
  '9': {
    Science: ['Mathematics', 'Science', 'Social Science', 'English', 'Hindi/Gujarati'],
    Commerce: ['Mathematics', 'Science', 'Social Science', 'English', 'Hindi/Gujarati'],
    General: ['Mathematics', 'Science', 'Social Science', 'English', 'Hindi/Gujarati']
  },
  '10': {
    Science: ['Mathematics', 'Science', 'Social Science', 'English', 'Hindi/Gujarati'],
    Commerce: ['Mathematics', 'Science', 'Social Science', 'English', 'Hindi/Gujarati'],
    General: ['Mathematics', 'Science', 'Social Science', 'English', 'Hindi/Gujarati']
  },
  '11': {
    Science: ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'English'],
    Commerce: ['Accountancy', 'Business Studies', 'Economics', 'Mathematics', 'English'],
    General: ['English', 'Mathematics', 'Social Science', 'Computer Science', 'Physical Education']
  },
  '12': {
    Science: ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'English'],
    Commerce: ['Accountancy', 'Business Studies', 'Economics', 'Mathematics', 'English'],
    General: ['English', 'Mathematics', 'Social Science', 'Computer Science', 'Physical Education']
  }
};

export async function saveStudent(id, data) {
  await set(ref(db, 'students/' + id), data);
}

export async function deleteStudentDB(id, resultsList) {
  await remove(ref(db, 'students/' + id));
  // Clean up student's exam results
  const toDelete = resultsList.filter(r => r.studentId === id);
  for (const r of toDelete) {
    await remove(ref(db, 'results/' + r.id));
  }
}
