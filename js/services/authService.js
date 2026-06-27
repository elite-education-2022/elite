// Authentication & Session Management Service
import { db, ref, set, remove } from '../config/firebase.js';

const FILTERS = [
  'saturate(1.4) contrast(1.15) hue-rotate(-8deg)',
  'saturate(1.6) contrast(1.3) sepia(0.15)',
  'saturate(0.8) contrast(1.4) hue-rotate(20deg)',
  'saturate(1.8) contrast(1.2) hue-rotate(-15deg) brightness(1.05)'
];

export function phoneKey(phone) {
  return phone.replace(/[^0-9]/g, '');
}

export function filterFor(seed) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h += seed.charCodeAt(i);
  return FILTERS[h % FILTERS.length];
}

export function escapeHtml(s) {
  return (s || '').toString().replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

// Submits a pending portal request from a student
export async function submitPendingRequest(phone, name, cls, stream) {
  const key = phoneKey(phone);
  await set(ref(db, 'pendingRequests/' + key), {
    phone,
    name,
    cls,
    stream,
    requestedAt: Date.now()
  });
}

// Approves a pending portal signup
export async function approvePending(pendingRequests, key) {
  const req = pendingRequests[key];
  if (!req) return null;
  
  await set(ref(db, 'portalStudents/' + key), {
    phone: req.phone,
    name: req.name,
    cls: req.cls,
    stream: req.stream,
    photo: null,
    avatarFilter: null,
    approvedAt: Date.now()
  });
  await remove(ref(db, 'pendingRequests/' + key));
  return req;
}

// Rejects a pending portal signup
export async function rejectPending(key) {
  await remove(ref(db, 'pendingRequests/' + key));
}

// Removes an approved student from the portal roster
export async function removePortalStudent(key) {
  await remove(ref(db, 'portalStudents/' + key));
}

// Avatar upload management
export async function saveAvatarToDB(key, photo, filter) {
  await set(ref(db, 'portalStudents/' + key + '/photo'), photo);
  await set(ref(db, 'portalStudents/' + key + '/avatarFilter'), filter);
}
