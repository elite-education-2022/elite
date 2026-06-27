// Admin Panel Application Entry Point
import { db, ref, onValue } from './config/firebase.js';
import { showToast } from './ui/notifications.js';
import { init3DScene } from './ui/visual3D.js';
import {
  initLogo,
  bindAdminUIEvents,
  renderAdminDashboard,
  renderStudentsList,
  renderResultsList,
  renderLeaderboardList,
  renderApprovalsTab
} from './ui/adminUI.js';

// Local Reactive State Representation
const state = {
  students: {},
  results: {},
  pendingRequests: {},
  portalStudents: {},
  portalMarks: {},
  lectures: {},
  adminSession: false
};

function showLoader(show) {
  const loader = document.getElementById('loader');
  if (loader) loader.style.display = show ? 'flex' : 'none';
}

function initApp() {
  showLoader(true);
  
  // Bind all admin onclick handles and navigations
  bindAdminUIEvents(state);
  
  // Core Firebase Listeners
  onValue(ref(db, 'students'), snap => {
    state.students = snap.val() || {};
    onValue(ref(db, 'results'), snap2 => {
      state.results = snap2.val() || {};
      showLoader(false);
      triggerAllRenders();
    });
  });

  onValue(ref(db, 'pendingRequests'), snap => {
    state.pendingRequests = snap.val() || {};
    renderApprovalsTab(state);
  });

  onValue(ref(db, 'portalStudents'), snap => {
    state.portalStudents = snap.val() || {};
    renderApprovalsTab(state);
  });

  onValue(ref(db, 'portalMarks'), snap => {
    state.portalMarks = snap.val() || {};
  });

  onValue(ref(db, 'lectures'), snap => {
    state.lectures = snap.val() || {};
    renderApprovalsTab(state);
  });
}

function triggerAllRenders() {
  renderAdminDashboard(state);
  renderStudentsList(state);
  renderResultsList(state);
  renderLeaderboardList(state);
}

// Bind DOM filter controls
document.addEventListener('DOMContentLoaded', () => {
  initLogo();
  initApp();
  init3DScene('threejs-container');
  
  // Attach DOM filtering changes
  ['sfClass', 'sfStream'].forEach(id => {
    document.getElementById(id)?.addEventListener('change', () => renderStudentsList(state));
  });
  document.getElementById('sfName')?.addEventListener('input', () => renderStudentsList(state));
  
  ['rClass', 'rStream', 'rExam'].forEach(id => {
    document.getElementById(id)?.addEventListener('change', () => renderResultsList(state));
  });
  document.getElementById('rName')?.addEventListener('input', () => renderResultsList(state));
  
  ['lClass', 'lStream', 'lExam'].forEach(id => {
    document.getElementById(id)?.addEventListener('change', () => renderLeaderboardList(state));
  });
});
