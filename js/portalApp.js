// Student Portal Application Entry Point
import { db, ref, onValue } from './config/firebase.js';
import { bindPortalUIEvents, renderPortalDashboard } from './ui/portalUI.js';

const state = {
  pendingRequests: {},
  portalStudents: {},
  portalMarks: {},
  lectures: {},
  results: {},
  students: {}
};

function showLoader(show) {
  const loader = document.getElementById('loader');
  if (loader) loader.style.display = show ? 'flex' : 'none';
}

function initApp() {
  showLoader(true);
  
  // Bind buttons click handles and options selection
  bindPortalUIEvents(state);
  
  // Connect listeners to sync portal contents
  onValue(ref(db, 'pendingRequests'), snap => {
    state.pendingRequests = snap.val() || {};
    showLoader(false);
    renderPortalDashboard(state);
  });
  
  onValue(ref(db, 'portalStudents'), snap => {
    state.portalStudents = snap.val() || {};
    renderPortalDashboard(state);
  });
  
  onValue(ref(db, 'portalMarks'), snap => {
    state.portalMarks = snap.val() || {};
    renderPortalDashboard(state);
  });
  
  onValue(ref(db, 'lectures'), snap => {
    state.lectures = snap.val() || {};
    renderPortalDashboard(state);
  });

  onValue(ref(db, 'results'), snap => {
    state.results = snap.val() || {};
    renderPortalDashboard(state);
  });

  onValue(ref(db, 'students'), snap => {
    state.students = snap.val() || {};
    renderPortalDashboard(state);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initApp();
});
