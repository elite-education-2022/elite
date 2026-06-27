// Student Portal UI Controller & Event Handler Module
import { phoneKey, filterFor, escapeHtml, submitPendingRequest, saveAvatarToDB } from '../services/authService.js';
import { getStudentInsights, checkUnlockedBadges, BADGES } from '../services/performanceService.js';
import { saveBulkMarksDB } from '../services/resultService.js';
import { showToast } from './notifications.js';

let myKey = null;
let avatarPreviewData = null;
let currentSelectedFilter = '';

// Quiz Engine variables
let quizTimerInterval = null;
let currentQuizQuestions = [];
let currentQuestionIndex = 0;
let quizScore = 0;
let quizTimeRemaining = 0;

const QUIZ_QUESTIONS = {
  Science: [
    { q: "What is the chemical formula of Ozone gas?", a: ["O2", "O3", "CO2", "H2O"], c: 1 },
    { q: "What is the SI unit of Electric Current?", a: ["Volt", "Watt", "Ohm", "Ampere"], c: 3 },
    { q: "What is the approximate speed of light in vacuum?", a: ["300,000 km/s", "150,000 km/s", "3,000 km/s", "1,000,000 km/s"], c: 0 },
    { q: "Which planet is known as the Red Planet?", a: ["Venus", "Mars", "Jupiter", "Saturn"], c: 1 },
    { q: "What is the pH level of pure water?", a: ["5", "9", "7", "14"], c: 2 }
  ],
  Mathematics: [
    { q: "What is the value of cos(0°)?", a: ["0", "0.5", "1", "Undefined"], c: 2 },
    { q: "Who is traditionally considered the Father of Geometry?", a: ["Pythagoras", "Euclid", "Newton", "Archimedes"], c: 1 },
    { q: "If 2x + 7 = 15, then what is the value of x?", a: ["4", "3", "5", "8"], c: 0 },
    { q: "What is the derivative of x² with respect to x?", a: ["x", "2", "2x", "x³"], c: 2 },
    { q: "The sum of angles of a triangle is always:", a: ["90°", "180°", "360°", "270°"], c: 1 }
  ],
  English: [
    { q: "Which of the following is a synonym of 'Eloquent'?", a: ["Silent", "Articulate", "Confused", "Slow"], c: 1 },
    { q: "Identify the conjunction in: 'I wanted to study, but I fell asleep.'", a: ["wanted", "to", "but", "asleep"], c: 2 },
    { q: "What is the superlative form of 'good'?", a: ["Goodest", "Better", "Best", "Great"], c: 2 },
    { q: "Identify the part of speech for 'quickly':", a: ["Noun", "Adjective", "Verb", "Adverb"], c: 3 },
    { q: "Which word is spelled correctly?", a: ["Receive", "Recieve", "Receve", "Riceive"], c: 0 }
  ]
};

export function bindPortalUIEvents(state) {
  // Check memory session
  const checkSession = () => {
    if (myKey && !state.portalStudents[myKey] && !state.pendingRequests[myKey]) {
      myKey = null;
      showLoginScreen();
      showToast('Credentials not approved or revoked.', true);
    } else if (myKey && state.pendingRequests[myKey] && !state.portalStudents[myKey]) {
      showPendingScreen();
    } else if (myKey && state.portalStudents[myKey]) {
      showDashboardScreen();
    }
  };

  const showLoginScreen = () => {
    document.getElementById('screen-login').style.display = 'block';
    document.getElementById('screen-pending').style.display = 'none';
    document.getElementById('screen-dashboard').style.display = 'none';
  };

  const showPendingScreen = () => {
    document.getElementById('screen-login').style.display = 'none';
    document.getElementById('screen-pending').style.display = 'block';
    document.getElementById('screen-dashboard').style.display = 'none';
    
    const req = state.pendingRequests[myKey];
    if (req) {
      document.getElementById('pendingName').textContent = req.name;
      document.getElementById('pendingMeta').textContent = `Std ${req.cls} · ${req.stream}`;
    }
  };

  const showDashboardScreen = () => {
    document.getElementById('screen-login').style.display = 'none';
    document.getElementById('screen-pending').style.display = 'none';
    document.getElementById('screen-dashboard').style.display = 'block';
    window.setStudentTab('home');
  };

  // Student Signin/Request
  window.submitLoginRequest = async function() {
    const phoneRaw = document.getElementById('loginPhone').value.trim();
    const name = document.getElementById('loginName').value.trim();
    const cls = document.getElementById('loginClass').value;
    const stream = document.getElementById('loginStream').value;

    if (!phoneRaw || phoneRaw.replace(/\D/g, '').length < 8) {
      showToast('Enter a valid phone number', true);
      return;
    }
    const key = phoneKey(phoneRaw);

    if (state.portalStudents[key]) {
      myKey = key;
      showDashboardScreen();
      renderPortalDashboard(state);
      return;
    }
    if (state.pendingRequests[key]) {
      myKey = key;
      showPendingScreen();
      return;
    }
    if (!name) {
      showToast('Enter your name to request access', true);
      return;
    }
    if (!cls || !stream) {
      showToast('Select your class and stream', true);
      return;
    }

    try {
      await submitPendingRequest(phoneRaw, name, cls, stream);
      myKey = key;
      showToast('Request sent! Waiting for approval.');
      showPendingScreen();
    } catch (e) {
      showToast('Submission error', true);
    }
  };

  // Student logout
  window.logout = function() {
    myKey = null;
    document.getElementById('loginPhone').value = '';
    document.getElementById('loginName').value = '';
    showLoginScreen();
  };

  // Portal tab navigator
  window.setStudentTab = function(tab) {
    document.querySelectorAll('.stu-tab').forEach(t => {
      t.classList.toggle('active', t.getAttribute('data-tab') === tab);
    });
    document.querySelectorAll('.stu-page').forEach(p => {
      p.classList.toggle('active', p.id === 'stupage-' + tab);
    });
    
    // Clear quiz timer if navigating away from quiz tab
    if (tab !== 'quiz') {
      clearInterval(quizTimerInterval);
    }
    
    renderPortalDashboard(state);
  };

  // Avatar file preview loading
  window.handleAvatarFile = function(input) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
      avatarPreviewData = e.target.result;
      const previewEl = document.getElementById('avatarPreviewCircle');
      currentSelectedFilter = filterFor(myKey + 'preview');
      
      if (previewEl) {
        previewEl.innerHTML = `<img src="${avatarPreviewData}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;filter:${currentSelectedFilter}"/>`;
      }
      
      // Update filters visual list
      renderFiltersContainer();
    };
    reader.readAsDataURL(file);
  };

  // Custom filter applier
  window.applyAvatarFilter = function(filterClass) {
    currentSelectedFilter = filterClass;
    const imgEl = document.querySelector('#avatarPreviewCircle img');
    if (imgEl) {
      imgEl.style.filter = filterClass;
    }
    renderFiltersContainer();
  };

  const renderFiltersContainer = () => {
    const container = document.getElementById('avatarFiltersContainer');
    if (!container) return;
    
    const filtersList = [
      { name: 'Default', value: '' },
      { name: 'Retro', value: 'sepia(0.6) saturate(1.2)' },
      { name: 'Cyber', value: 'hue-rotate(90deg) saturate(1.8)' },
      { name: 'Warm', value: 'saturate(1.4) contrast(1.15) hue-rotate(-8deg)' },
      { name: 'Cool', value: 'hue-rotate(180deg) brightness(1.1)' },
      { name: 'Vintage', value: 'contrast(1.2) sepia(0.35) brightness(0.9)' }
    ];

    container.innerHTML = `
      <div style="font-size:0.7rem;color:var(--gray);margin-bottom:8px;width:100%">CHOOSE ARTISTIC FILTER:</div>
      ${filtersList.map(f => `
        <button class="avatar-filter-tag ${currentSelectedFilter === f.value ? 'active' : ''}" onclick="applyAvatarFilter('${f.value}')">
          ${f.name}
        </button>
      `).join('')}
    `;
  };

  // Commits avatar updates
  window.saveAvatar = async function() {
    if (!avatarPreviewData) {
      showToast('Choose a photo first', true);
      return;
    }
    try {
      await saveAvatarToDB(myKey, avatarPreviewData, currentSelectedFilter);
      avatarPreviewData = null;
      currentSelectedFilter = '';
      const filterCont = document.getElementById('avatarFiltersContainer');
      if (filterCont) filterCont.innerHTML = '';
      showToast('✅ Premium avatar generated and saved!');
      renderPortalDashboard(state);
    } catch (e) {
      showToast('Error uploading avatar', true);
    }
  };

  // QUIZ SIMULATOR INTERACTION LOGIC
  window.startPracticeQuiz = function(subject) {
    currentQuizQuestions = QUIZ_QUESTIONS[subject] || [];
    currentQuestionIndex = 0;
    quizScore = 0;
    quizTimeRemaining = 30; // 30 seconds limit for the test
    
    const startEl = document.getElementById('quiz-start-view');
    const playEl = document.getElementById('quiz-play-view');
    const resultsEl = document.getElementById('quiz-results-view');
    
    if (startEl) startEl.style.display = 'none';
    if (playEl) playEl.style.display = 'block';
    if (resultsEl) resultsEl.style.display = 'none';
    
    loadQuizQuestion();
    
    clearInterval(quizTimerInterval);
    quizTimerInterval = setInterval(() => {
      quizTimeRemaining--;
      updateQuizTimerVisual();
      if (quizTimeRemaining <= 0) {
        finishPracticeQuiz();
      }
    }, 1000);
  };

  const updateQuizTimerVisual = () => {
    const timerEl = document.getElementById('quizTimer');
    if (timerEl) {
      timerEl.textContent = `⏱️ ${quizTimeRemaining}s`;
      timerEl.className = 'quiz-timer' + (quizTimeRemaining <= 8 ? ' warning' : '');
    }
  };

  const loadQuizQuestion = () => {
    const q = currentQuizQuestions[currentQuestionIndex];
    if (!q) return;
    
    const countEl = document.getElementById('quizQuestionCount');
    if (countEl) countEl.textContent = `Question ${currentQuestionIndex + 1} of ${currentQuizQuestions.length}`;
    
    const textEl = document.getElementById('quizQuestionText');
    if (textEl) textEl.textContent = q.q;
    
    const optionsEl = document.getElementById('quizOptionsGrid');
    if (optionsEl) {
      optionsEl.innerHTML = q.a.map((opt, i) => `
        <button class="option-btn" onclick="submitQuizAnswer(${i})">${escapeHtml(opt)}</button>
      `).join('');
    }
  };

  window.submitQuizAnswer = function(selectedIndex) {
    const q = currentQuizQuestions[currentQuestionIndex];
    const btns = document.querySelectorAll('#quizOptionsGrid .option-btn');
    
    // Disable other clicks
    btns.forEach(btn => btn.setAttribute('disabled', 'true'));
    
    const correctIndex = q.c;
    if (selectedIndex === correctIndex) {
      btns[selectedIndex].classList.add('correct');
      quizScore++;
      showToast('Correct answer! +20 XP');
    } else {
      btns[selectedIndex].classList.add('wrong');
      btns[correctIndex].classList.add('correct');
      showToast('Incorrect answer!', true);
    }
    
    setTimeout(() => {
      currentQuestionIndex++;
      if (currentQuestionIndex < currentQuizQuestions.length) {
        loadQuizQuestion();
      } else {
        finishPracticeQuiz();
      }
    }, 1500);
  };

  const finishPracticeQuiz = async () => {
    clearInterval(quizTimerInterval);
    
    const playEl = document.getElementById('quiz-play-view');
    const resultsEl = document.getElementById('quiz-results-view');
    
    if (playEl) playEl.style.display = 'none';
    if (resultsEl) resultsEl.style.display = 'block';
    
    const pct = Math.round((quizScore / currentQuizQuestions.length) * 100);
    const scoreValEl = document.getElementById('quizScoreValue');
    if (scoreValEl) scoreValEl.textContent = `${quizScore} / ${currentQuizQuestions.length}`;
    
    const scorePctEl = document.getElementById('quizScorePct');
    if (scorePctEl) scorePctEl.textContent = `Score: ${pct}%`;
    
    // Commit the practice test score to Firebase
    const stu = state.portalStudents[myKey];
    if (stu) {
      const entryId = 'pm_' + Date.now() + '_' + myKey;
      const data = {
        phoneKey: myKey,
        testName: 'Mock Quiz Simulator',
        subject: document.getElementById('quizSubjectSelect').value,
        cls: stu.cls,
        score: quizScore * 20, // 20 marks per question, total 100
        maxMarks: 100,
        date: Date.now()
      };
      
      try {
        await saveBulkMarksDB([{ id: entryId, data }]);
        showToast('✅ Scores saved to achievements records!');
      } catch (err) {
        console.error('Quiz save error', err);
      }
    }
  };

  window.resetQuizRoster = function() {
    const startEl = document.getElementById('quiz-start-view');
    const playEl = document.getElementById('quiz-play-view');
    const resultsEl = document.getElementById('quiz-results-view');
    
    if (startEl) startEl.style.display = 'block';
    if (playEl) playEl.style.display = 'none';
    if (resultsEl) resultsEl.style.display = 'none';
  };

  // Run initial session check
  checkSession();
}

// Render data elements specifically for Student Dashboard
export function renderPortalDashboard(state) {
  if (!myKey || !state.portalStudents[myKey]) return;
  const stu = state.portalStudents[myKey];
  
  // Set header details
  const nameEl = document.getElementById('headerName');
  if (nameEl) nameEl.textContent = stu.name;
  
  const metaEl = document.getElementById('headerMeta');
  if (metaEl) metaEl.textContent = `Std ${stu.cls} · ${stu.stream}`;
  
  const avatarEl = document.getElementById('headerAvatar');
  if (avatarEl) {
    avatarEl.innerHTML = stu.photo
      ? `<img src="${stu.photo}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;filter:${stu.avatarFilter || ''}"/>`
      : `<span>${escapeHtml(stu.name.charAt(0))}</span>`;
  }
  
  const myMarks = Object.values(state.portalMarks).filter(m => m.phoneKey === myKey);
  const myLectures = Object.values(state.lectures).filter(l => l.cls === stu.cls);
  const myResults = Object.values(state.results).filter(r => state.students[r.studentId]?.phone?.replace(/\D/g, '') === myKey);
  
  // Compute Analytics insights
  const analytics = getStudentInsights(myKey, state.portalMarks, myResults);

  // 1. Render HOME tab
  const homeEl = document.getElementById('stupage-home');
  if (homeEl) {
    const recent = myMarks.slice(-3).reverse();
    homeEl.innerHTML = `
      <div class="stats-grid">
        <div class="stat-box"><div class="stat-num">${myMarks.length}</div><div class="stat-label">Tests Done</div></div>
        <div class="stat-box"><div class="stat-num">${analytics.avgPct}%</div><div class="stat-label">Avg Accuracy</div></div>
      </div>
      
      <div class="insight-box">
        <div class="insight-title">💡 Study Insights Profile</div>
        <div class="insight-text">
          • <span class="insight-strength">Subject Strength:</span> ${escapeHtml(analytics.strength)}<br/>
          • <span class="insight-target">Revision Target:</span> ${escapeHtml(analytics.target)}
        </div>
      </div>
      
      <div class="section-lbl">Recent Practice Tests</div>
      ${recent.length ? recent.map(m => `
        <div class="stu-item">
          <div class="stu-info"><h3>${escapeHtml(m.testName)}</h3><p>${escapeHtml(m.subject)} · Max: ${m.maxMarks}</p></div>
          <div style="font-size:1.15rem;font-weight:900;color:var(--gold-glow)">${m.score}/${m.maxMarks}</div>
        </div>`).join('') : '<div class="empty">No tests submitted yet. Go to Practice Quiz tab!</div>'}
      
      <div class="section-lbl" style="margin-top:16px">Materials Alert</div>
      <div class="empty" style="padding:15px;font-size:0.78rem">${myLectures.length} file${myLectures.length === 1 ? '' : 's'} uploaded for Std ${escapeHtml(stu.cls)} (Check Lectures Vault)</div>
    `;
  }

  // 2. Render RESULTS tab
  const resultsEl = document.getElementById('stupage-results');
  if (resultsEl) {
    if (!myMarks.length) {
      resultsEl.innerHTML = '<div class="empty">No practice test marks or formal sheets recorded yet.</div>';
    } else {
      const bySubject = {};
      myMarks.forEach(m => {
        (bySubject[m.subject] = bySubject[m.subject] || []).push(m);
      });
      resultsEl.innerHTML = Object.keys(bySubject).map(subject => `
        <div class="section-lbl">${escapeHtml(subject)}</div>
        ${bySubject[subject].map(m => {
          const classMarks = Object.values(state.portalMarks).filter(x => x.testName === m.testName && x.subject === m.subject && x.cls === m.cls);
          const classAvg = Math.round(classMarks.reduce((a, x) => a + x.score, 0) / classMarks.length);
          const sorted = classMarks.slice().sort((a, b) => b.score - a.score);
          const rank = sorted.findIndex(x => x.phoneKey === myKey) + 1;
          
          return `<div class="stu-item">
            <div class="stu-info">
              <h3>${escapeHtml(m.testName)}</h3>
              <p>Class Average: ${classAvg} | Rank: #${rank}/${classMarks.length}</p>
            </div>
            <div style="font-size:1.1rem;font-weight:900;color:var(--gold-glow)">${m.score}/${m.maxMarks}</div>
          </div>`;
        }).join('')}
      `).join('');
    }
  }

  // 3. Render LECTURES tab
  const lecEl = document.getElementById('stupage-lectures');
  if (lecEl) {
    lecEl.innerHTML = myLectures.length ? myLectures.map(l => `
      <a href="${l.data}" download="${escapeHtml(l.name)}" style="text-decoration:none;color:inherit">
        <div class="stu-item">
          <div class="stu-info">
            <h3>📄 ${escapeHtml(l.name)}</h3>
            <p>Subject: ${escapeHtml(l.subject)}</p>
          </div>
          <span style="color:var(--gold);font-size:1.15rem">⬇</span>
        </div>
      </a>
    `).join('') : '<div class="empty">No study note documents available for Std ' + escapeHtml(stu.cls) + ' yet.</div>';
  }

  // 4. Render ACHIEVEMENTS tab (Gamified Badges with 3D Flip/Hover visuals)
  const achEl = document.getElementById('stupage-achievements');
  if (achEl) {
    const unlockedSet = checkUnlockedBadges(myKey, state.portalMarks, myResults);
    achEl.innerHTML = `
      <div class="section-lbl" style="margin-top:0">🏆 Virtual Badges Collection</div>
      <p style="font-size:0.75rem;color:var(--gray);margin-bottom:15px">Hover cards to test 3D tilt. Unlock badges by scoring high in tests.</p>
      <div class="badge-3d-grid">
        ${BADGES.map(b => {
          const isUnlocked = unlockedSet.has(b.id);
          return `
            <div class="badge-3d-card ${isUnlocked ? 'unlocked' : 'locked'}" title="${b.desc}">
              <div class="badge-3d-content">
                <div class="badge-3d-icon-wrapper">
                  ${b.icon}
                </div>
                <div class="badge-3d-title">${escapeHtml(b.title)}</div>
                <div class="badge-3d-desc">${escapeHtml(b.desc)}</div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  // 5. Render AVATAR tab circle
  const bigCircleEl = document.getElementById('avatarPreviewCircle');
  if (bigCircleEl && !avatarPreviewData) {
    bigCircleEl.innerHTML = stu.photo
      ? `<img src="${stu.photo}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;filter:${stu.avatarFilter || ''}"/>`
      : `<span style="font-size:2.2rem">👤</span>`;
  }
}
