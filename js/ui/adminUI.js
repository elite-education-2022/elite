// Admin UI Controller & Event Handler Module
import { SUBJECTS, saveStudent, deleteStudentDB } from '../services/studentService.js';
import { getGrade, saveResult, deleteResultDB, saveBulkMarksDB } from '../services/resultService.js';
import { addLectureDB, removeLectureDB } from '../services/lectureService.js';
import { approvePending, rejectPending, removePortalStudent } from '../services/authService.js';
import { showToast } from './notifications.js';

let logoDataURL = '';
let currentSlipId = null;
let bulkRows = [];
let bulkTestMeta = {};

export function initLogo() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#1a3a6b"/><stop offset="100%" stop-color="#0a1628"/></linearGradient>
      <linearGradient id="g2" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#f0c040"/><stop offset="100%" stop-color="#c9a84c"/></linearGradient>
    </defs>
    <rect width="120" height="120" rx="14" fill="url(#g1)"/>
    <path d="M60 14 L88 26 L88 62 Q88 84 60 97 Q32 84 32 62 L32 26 Z" fill="none" stroke="url(#g2)" stroke-width="3.5"/>
    <path d="M60 20 L84 31 L84 62 Q84 81 60 93 Q36 81 36 62 L36 31 Z" fill="rgba(201,168,76,.1)"/>
    <text x="60" y="70" text-anchor="middle" font-family="Georgia,serif" font-size="31" font-weight="900" fill="url(#g2)">E</text>
    <text x="60" y="108" text-anchor="middle" font-family="Arial,sans-serif" font-size="7.5" font-weight="700" fill="#c9a84c" letter-spacing="2">ELITE EDU</text>
  </svg>`;
  logoDataURL = 'data:image/svg+xml;base64,' + btoa(svg);
  const logoEl = document.getElementById('logoImg');
  if (logoEl) logoEl.src = logoDataURL;
}

export function bindAdminUIEvents(state) {
  // Navigation Tabs
  window.showTab = function(tab) {
    const tabs = ['dashboard', 'students', 'marks', 'results', 'leaderboard', 'approvals', 'portalstudents', 'lectures'];
    document.querySelectorAll('.tab').forEach((t, i) => {
      t.classList.toggle('active', tabs[i] === tab);
    });
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    
    const pageEl = document.getElementById('page-' + tab);
    if (pageEl) pageEl.classList.add('active');
  };

  // Add Student
  window.addStudent = async function() {
    const name = document.getElementById('stName').value.trim();
    const roll = document.getElementById('stRoll').value.trim();
    const cls = document.getElementById('stClass').value;
    const stream = document.getElementById('stStream').value;
    const year = document.getElementById('stYear').value;
    const phone = document.getElementById('stPhone').value.trim();
    
    if (!name || !cls || !stream) {
      showToast('Fill name, class & stream!', true);
      return;
    }
    
    const dup = Object.values(state.students).find(
      s => s.roll === roll && s.class === cls && s.stream === stream && s.year === year && roll !== ''
    );
    if (dup) {
      showToast('Roll number already exists in this class!', true);
      return;
    }
    
    const id = 'stu_' + Date.now();
    const data = { id, name, roll, class: cls, stream, year, phone, addedOn: new Date().toLocaleDateString('en-IN') };
    
    try {
      await saveStudent(id, data);
      showToast(`✅ ${name} added!`);
      window.clearStudentForm();
    } catch (e) {
      showToast('Error saving student', true);
    }
  };

  window.clearStudentForm = function() {
    ['stName', 'stRoll', 'stPhone'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    document.getElementById('stClass').value = '';
    document.getElementById('stStream').value = '';
    document.getElementById('stYear').value = '2024-25';
  };

  // Delete Student
  window.deleteStudent = async function(id) {
    if (!confirm('Delete this student and all their results?')) return;
    try {
      await deleteStudentDB(id, Object.values(state.results));
      showToast('Student deleted.');
    } catch (e) {
      showToast('Delete operation failed', true);
    }
  };

  // Filters students for entering marks dropdown
  window.filterStudentsForMarks = function() {
    const fc = document.getElementById('mClass')?.value || '';
    const fs = document.getElementById('mStream')?.value || '';
    const sel = document.getElementById('mStudent');
    if (!sel) return;
    const prev = sel.value;
    const list = Object.values(state.students).filter(s => (!fc || s.class === fc) && (!fs || s.stream === fs));
    
    sel.innerHTML = '<option value="">-- Select Student --</option>' +
      list.map(s => `<option value="${s.id}">${s.name} (#${s.roll || '—'}) — Std ${s.class} ${s.stream}</option>`).join('');
    if (prev) sel.value = prev;
    window.loadStudentMarks();
  };

  window.goEnterMarks = function(studentId) {
    window.showTab('marks');
    setTimeout(() => {
      document.getElementById('mClass').value = '';
      document.getElementById('mStream').value = '';
      window.filterStudentsForMarks();
      document.getElementById('mStudent').value = studentId;
      window.loadStudentMarks();
    }, 100);
  };

  window.loadStudentMarks = function() {
    const sid = document.getElementById('mStudent').value;
    const mc = document.getElementById('marksCard');
    const rc = document.getElementById('remarkCardM');
    if (!sid) {
      if (mc) mc.style.display = 'none';
      if (rc) rc.style.display = 'none';
      return;
    }
    const stu = state.students[sid];
    if (!stu) {
      if (mc) mc.style.display = 'none';
      if (rc) rc.style.display = 'none';
      return;
    }
    const subjs = SUBJECTS[stu.class]?.[stu.stream] || SUBJECTS[stu.class]?.General || [];
    const titleEl = document.getElementById('marksCardTitle');
    if (titleEl) titleEl.textContent = `📚 Marks for ${stu.name} — Std ${stu.class} ${stu.stream}`;
    
    const rowsEl = document.getElementById('marksRows');
    if (rowsEl) {
      rowsEl.innerHTML = subjs.map(s => `
        <tr>
          <td><input value="${s}" class="subj-name" style="font-weight:600"/></td>
          <td><input type="number" class="subj-obt" placeholder="0" min="0" max="200"/></td>
          <td><input type="number" class="subj-max" value="100" min="1" max="200"/></td>
        </tr>`).join('');
    }
    if (mc) mc.style.display = 'block';
    if (rc) rc.style.display = 'block';
  };

  window.addExtraSubject = function() {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td><input class="subj-name" placeholder="Subject Name"/></td><td><input type="number" class="subj-obt" placeholder="0" min="0"/></td><td><input type="number" class="subj-max" value="100" min="1"/></td>`;
    const rowsEl = document.getElementById('marksRows');
    if (rowsEl) rowsEl.appendChild(tr);
  };

  // Saves manual results
  window.saveMarks = async function() {
    const sid = document.getElementById('mStudent').value;
    const exam = document.getElementById('mExam').value;
    const teacher = document.getElementById('mTeacher').value.trim();
    const remark = document.getElementById('mRemark').value.trim();
    
    if (!sid) {
      showToast('Select a student first!', true);
      return;
    }
    const stu = state.students[sid];
    const names = [...document.querySelectorAll('.subj-name')].map(i => i.value.trim());
    const obts = [...document.querySelectorAll('.subj-obt')].map(i => parseFloat(i.value) || 0);
    const maxs = [...document.querySelectorAll('.subj-max')].map(i => parseFloat(i.value) || 100);
    
    if (!names.length) {
      showToast('No subjects found!', true);
      return;
    }
    
    const subjects = names.map((n, i) => ({ name: n, obtained: obts[i], max: maxs[i] }));
    const totalObt = subjects.reduce((a, s) => a + s.obtained, 0);
    const totalMax = subjects.reduce((a, s) => a + s.max, 0);
    const pct = Math.round((totalObt / totalMax) * 1000) / 10;
    const grade = getGrade(pct);
    const passed = subjects.every(s => (s.obtained / s.max) * 100 >= 35);
    
    // Check if result already exists for student/exam combo and clear it
    const oldKey = Object.keys(state.results).find(k => state.results[k].studentId === sid && state.results[k].exam === exam);
    if (oldKey) {
      await deleteResultDB(oldKey);
    }
    
    const id = 'res_' + Date.now();
    try {
      await saveResult(id, {
        id,
        studentId: sid,
        exam,
        teacher,
        remark,
        subjects,
        totalObt,
        totalMax,
        pct,
        grade: grade.g,
        passed,
        date: new Date().toLocaleDateString('en-IN')
      });
      showToast(`Result saved for ${stu.name}!`);
      window.clearMarksForm();
    } catch (e) {
      showToast('Error saving result', true);
    }
  };

  window.clearMarksForm = function() {
    document.getElementById('mStudent').value = '';
    document.getElementById('mTeacher').value = '';
    document.getElementById('mRemark').value = '';
    const mc = document.getElementById('marksCard');
    const rc = document.getElementById('remarkCardM');
    if (mc) mc.style.display = 'none';
    if (rc) rc.style.display = 'none';
  };

  // Result Slip PDF Viewer / Export
  window.viewSlip = function(rid) {
    const r = state.results[rid];
    if (!r) return;
    const stu = state.students[r.studentId] || { name: 'Unknown', roll: '', class: '', stream: '', year: '2024-25' };
    currentSlipId = rid;
    
    const contentEl = document.getElementById('slipContent');
    if (contentEl) {
      contentEl.innerHTML = `
      <div class="slip" id="slipPrint">
        <div class="slip-header">
          <img src="${logoDataURL}" class="slip-logo" alt="Elite Education"/>
          <div class="slip-title">ELITE EDUCATION</div>
          <div class="slip-tagline">Excellence in Education &nbsp;|&nbsp; Ahmedabad, Gujarat</div>
          <div class="slip-exam">${r.exam.toUpperCase()} &nbsp;—&nbsp; ${stu.year || '2024-25'}</div>
        </div>
        <div class="slip-student">
          <div><span>Student: </span><b>${stu.name}</b></div>
          <div><span>Roll No: </span><b>${stu.roll || '—'}</b></div>
          <div><span>Class: </span><b>Std ${stu.class} — ${stu.stream}</b></div>
          <div><span>Date: </span><b>${r.date}</b></div>
        </div>
        <table class="slip-table">
          <thead><tr><th>#</th><th>SUBJECT</th><th>OBTAINED</th><th>MAX</th><th>%</th><th>GRADE</th></tr></thead>
          <tbody>
            ${r.subjects.map((sub, i) => {
              const sp = Math.round((sub.obtained / sub.max) * 100);
              return `<tr>
                <td>${i + 1}</td>
                <td style="text-align:left;font-weight:600">${sub.name}</td>
                <td>${sub.obtained}</td>
                <td>${sub.max}</td>
                <td>${sp}%</td>
                <td><b>${getGrade(sp).g}</b></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
        <div class="slip-total">
          <span>TOTAL: ${r.totalObt} / ${r.totalMax}</span>
          <span>PERCENTAGE: ${r.pct}%</span>
          <span class="${r.passed ? 'pass' : 'fail'}">${r.passed ? '✅ PASS' : '❌ FAIL'}</span>
        </div>
        <div class="slip-bottom">
          <div class="slip-grade-box">
            <div style="font-size:.68rem;color:#666;font-weight:700;margin-bottom:3px">GRADE</div>
            <div class="slip-grade-big">${r.grade}</div>
          </div>
          <div class="slip-remark">
            <b style="color:#060d1a">Remark:</b> ${r.remark || 'Keep up the good work!'}<br/>
            ${r.teacher ? `<br/><b style="color:#555">Entered by:</b> ${r.teacher}` : ''}
          </div>
        </div>
        <div class="slip-footer">
          Computer-generated result slip &nbsp;|&nbsp; Elite Education &nbsp;|&nbsp; Staff Sealed
        </div>
      </div>`;
    }
    
    const msgEl = document.getElementById('imgLoadingMsg');
    if (msgEl) msgEl.innerHTML = '';
    
    const modalEl = document.getElementById('slipModal');
    if (modalEl) modalEl.classList.add('show');
  };

  window.closeModal = function() {
    const modalEl = document.getElementById('slipModal');
    if (modalEl) modalEl.classList.remove('show');
  };

  window.printSlip = function() {
    const el = document.getElementById('slipPrint');
    if (!el) return;
    const printArea = document.getElementById('printArea');
    if (printArea) printArea.innerHTML = el.outerHTML;
    window.print();
  };

  window.downloadImage = async function() {
    const el = document.getElementById('slipPrint');
    if (!el) {
      showToast('No slip render found!', true);
      return;
    }
    const msgEl = document.getElementById('imgLoadingMsg');
    if (msgEl) {
      msgEl.innerHTML = '<div class="img-loading"><span class="spin"></span> Generating premium PNG slip...</div>';
    }
    try {
      const canvas = await html2canvas(el, {
        scale: 2.5,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false
      });
      const imgData = canvas.toDataURL('image/png');
      const r = state.results[currentSlipId];
      const stu = state.students[r?.studentId] || { name: 'student' };
      const link = document.createElement('a');
      link.download = `${stu.name.replace(/\s+/g, '_')}_result.png`;
      link.href = imgData;
      link.click();
      if (msgEl) msgEl.innerHTML = '';
      showToast('Slip image downloaded successfully!');
    } catch (e) {
      if (msgEl) msgEl.innerHTML = '';
      showToast('Image extraction failed!', true);
    }
  };

  window.shareWhatsApp = function() {
    const r = state.results[currentSlipId];
    if (!r) return;
    const stu = state.students[r.studentId] || { name: 'Student', roll: '', class: '', stream: '', year: '' };
    const msg = `🎓 *ELITE EDUCATION — Result Slip*\n\n👤 *Student:* ${stu.name}${stu.roll ? ' (#' + stu.roll + ')' : ''}\n📚 *Class:* Std ${stu.class} — ${stu.stream}\n📝 *Exam:* ${r.exam} (${stu.year})\n\n${r.subjects.map(s => `• ${s.name}: ${s.obtained}/${s.max} (${Math.round((s.obtained/s.max)*100)}%)`).join('\n')}\n\n📊 *Total:* ${r.totalObt}/${r.totalMax}\n📈 *Percentage:* ${r.pct}%\n🏅 *Grade:* ${r.grade}\n${r.passed ? '✅ *RESULT: PASS*' : '❌ *RESULT: FAIL*'}\n${r.remark ? '\n💬 ' + r.remark : ''}\n\n_Elite Education_`;
    const phone = stu.phone ? stu.phone.replace(/\D/g, '') : '';
    window.open('https://wa.me/' + (phone || '') + '?text=' + encodeURIComponent(msg), '_blank');
  };

  window.deleteResult = async function(id) {
    if (!confirm('Delete this result record?')) return;
    try {
      await deleteResultDB(id);
      showToast('Result deleted.');
    } catch (e) {
      showToast('Error deleting result', true);
    }
  };

  // Staff Portal Login/Security
  const ADMIN_CODE = 'elite2026';
  window.tryAdminLogin = function() {
    const code = document.getElementById('portalAdminCode').value;
    if (code === ADMIN_CODE) {
      state.adminSession = true;
      document.getElementById('portalLoginScreen').style.display = 'none';
      document.getElementById('portalAdminUnlocked').style.display = 'block';
      showToast('Staff credentials approved!');
    } else {
      showToast('Invalid admin access code!', true);
    }
  };

  window.portalAdminLogout = function() {
    state.adminSession = false;
    document.getElementById('portalAdminUnlocked').style.display = 'none';
    document.getElementById('portalLoginScreen').style.display = 'block';
  };

  // Portal Student Signups approvals
  window.approveReq = async function(key) {
    try {
      const approvedReq = await approvePending(state.pendingRequests, key);
      showToast('Student access approved! ✅');
      if (approvedReq) {
        const portalUrl = window.location.href.replace('index.html', 'portal.html');
        const msg = `🎓 *Welcome to Elite Education!*\n\nHi ${approvedReq.name}, your student portal access has been approved ✅\n\nLog in here using this same phone number:\n${portalUrl}\n\nYou can check test results, download study notes, and set up your student avatar.\n\n_Elite Education_`;
        const cleanPhone = approvedReq.phone.replace(/\D/g, '');
        window.open('https://wa.me/' + cleanPhone + '?text=' + encodeURIComponent(msg), '_blank');
      }
    } catch (e) {
      showToast('Approval action failed', true);
    }
  };

  window.rejectReq = async function(key) {
    try {
      await rejectPending(key);
      showToast('Signup request rejected.');
    } catch (e) {
      showToast('Rejection failed', true);
    }
  };

  window.sharePortalLink = function() {
    const portalUrl = window.location.href.replace('index.html', 'portal.html');
    const msg = `🎓 *Elite Education — Student Portal Access*\n\nView exam slips, review study notes, and check performance insights!\n\n👉 ${portalUrl}\n\nSubmit your registration to request portal credentials.`;
    window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
  };

  window.removePortalStu = async function(key) {
    if (!confirm('Revoke access for this student?')) return;
    try {
      await removePortalStudent(key);
      showToast('Access revoked.');
    } catch (e) {
      showToast('Failed to revoke access', true);
    }
  };

  // Lecture Vault Uploads
  window.handleLectureUpload = function(input) {
    const file = input.files[0];
    if (!file) return;
    const cls = document.getElementById('lecClassSelect').value;
    const subject = document.getElementById('lecSubjectInput').value.trim();
    if (!subject) {
      showToast('Enter a subject name first', true);
      return;
    }
    const reader = new FileReader();
    reader.onload = async function(e) {
      try {
        await addLectureDB({
          name: file.name,
          cls,
          subject,
          data: e.target.result,
          uploadedAt: Date.now()
        });
        showToast('Lecture note uploaded!');
        document.getElementById('lecSubjectInput').value = '';
        input.value = '';
      } catch (err) {
        showToast('File write error', true);
      }
    };
    reader.readAsDataURL(file);
  };

  window.removeLectureAdmin = async function(id) {
    if (!confirm('Remove this lecture note?')) return;
    try {
      await removeLectureDB(id);
      showToast('Lecture deleted.');
    } catch (e) {
      showToast('Delete operation failed', true);
    }
  };

  // Bulk Marks Loader Roster
  window.loadBulkRoster = function() {
    const testName = document.getElementById('bulkTestName').value.trim();
    const subject = document.getElementById('bulkSubject').value.trim();
    const maxMarks = parseInt(document.getElementById('bulkMaxMarks').value) || 100;
    const cls = document.getElementById('bulkClassSelect').value;
    
    if (!testName || !subject) {
      showToast('Enter test name & subject', true);
      return;
    }
    
    const roster = Object.entries(state.portalStudents).filter(([k, s]) => s.cls === cls);
    if (!roster.length) {
      showToast('No approved students in this class roster!', true);
      return;
    }
    
    bulkTestMeta = { testName, subject, maxMarks, cls };
    bulkRows = roster.map(([key, s]) => ({ key, name: s.name }));
    
    const gridEl = document.getElementById('bulkGridArea');
    if (gridEl) {
      gridEl.innerHTML = `
        <p class="section-lbl">${testName} · ${subject} · Max ${maxMarks}</p>
        ${bulkRows.map(r => `
          <div class="bulk-roster-row">
            <span style="flex:1;font-size:0.83rem;font-weight:600">${r.name}</span>
            <input type="number" class="bulk-score" data-key="${r.key}" placeholder="Marks" min="0" max="${maxMarks}" style="width:100px;margin-bottom:0"/>
          </div>
        `).join('')}
        <button class="btn btn-gold" style="margin-top:12px;width:100%" onclick="saveBulkMarks()">💾 Save Marks for Class</button>
      `;
    }
  };

  window.saveBulkMarks = async function() {
    const inputs = document.querySelectorAll('.bulk-score');
    const entries = [];
    inputs.forEach(inp => {
      const v = inp.value;
      if (v !== '' && !isNaN(parseFloat(v))) {
        const key = inp.getAttribute('data-key');
        const id = 'pm_' + Date.now() + '_' + key;
        entries.push({
          id,
          data: {
            phoneKey: key,
            testName: bulkTestMeta.testName,
            subject: bulkTestMeta.subject,
            cls: bulkTestMeta.cls,
            score: parseFloat(v),
            maxMarks: bulkTestMeta.maxMarks,
            date: Date.now()
          }
        });
      }
    });
    
    if (!entries.length) {
      showToast('Enter at least one score!', true);
      return;
    }
    
    try {
      await saveBulkMarksDB(entries);
      showToast(`Saved marks for ${entries.length} students!`);
      const gridEl = document.getElementById('bulkGridArea');
      if (gridEl) gridEl.innerHTML = '';
      document.getElementById('bulkTestName').value = '';
      document.getElementById('bulkSubject').value = '';
    } catch (e) {
      showToast('Error writing batch scores', true);
    }
  };
}

// Renders the statistics and lists for the Admin console
export function renderAdminDashboard(state) {
  const stuList = Object.values(state.students);
  const resList = Object.values(state.results);
  const avg = resList.length ? Math.round(resList.reduce((a, r) => a + r.pct, 0) / resList.length * 10) / 10 : 0;
  
  const statsEl = document.getElementById('statsArea');
  if (statsEl) {
    statsEl.innerHTML = `
      <div class="stats-grid">
        <div class="stat-box"><div class="stat-num">${stuList.length}</div><div class="stat-label">Total Students</div></div>
        <div class="stat-box"><div class="stat-num">${resList.length}</div><div class="stat-label">Total Results</div></div>
        <div class="stat-box"><div class="stat-num">${avg}%</div><div class="stat-label">Average Performance</div></div>
      </div>`;
  }
  
  const recent = resList.sort((a, b) => b.id.localeCompare(a.id)).slice(0, 5);
  const recentListEl = document.getElementById('recentList');
  if (recentListEl) {
    recentListEl.innerHTML = recent.length ? recent.map(r => {
      const stu = state.students[r.studentId] || { name: 'Unknown', roll: '', class: '', stream: '' };
      return `<div class="stu-item" onclick="viewSlip('${r.id}')">
        <div class="stu-info">
          <h3>${stu.name} <span style="color:var(--gray);font-weight:400;font-size:0.75rem">#${stu.roll || '—'}</span></h3>
          <p>Std ${stu.class} | ${stu.stream} | ${r.exam}</p>
          <span class="badge ${getGrade(r.pct).c}">${r.grade} — ${r.pct}%</span>
        </div>
        <div style="text-align:right">
          <div style="font-size:1.3rem;font-weight:900;color:var(--gold-glow)">${r.pct}%</div>
          <div class="${r.passed ? 'pass' : 'fail'}" style="font-size:0.72rem;margin-top:2px">${r.passed ? 'PASS' : 'FAIL'}</div>
          <div style="font-size:0.67rem;color:var(--gray);margin-top:2px">${r.date}</div>
        </div>
      </div>`;
    }).join('') : '<div class="empty">No results recorded yet. Click Enter Marks to begin!</div>';
  }
}

export function renderStudentsList(state) {
  const fc = document.getElementById('sfClass')?.value || '';
  const fs = document.getElementById('sfStream')?.value || '';
  const fn = (document.getElementById('sfName')?.value || '').toLowerCase();
  
  const list = Object.values(state.students).filter(
    s => (!fc || s.class === fc) && (!fs || s.stream === fs) && (!fn || s.name?.toLowerCase().includes(fn))
  );
  
  const el = document.getElementById('studentList');
  if (!el) return;
  
  el.innerHTML = list.length ? list.map(s => {
    const sRes = Object.values(state.results).filter(r => r.studentId === s.id).sort((a, b) => b.id.localeCompare(a.id));
    const latest = sRes[0];
    return `<div class="stu-item">
      <div class="stu-info">
        <h3>${s.name} <span style="color:var(--gray);font-weight:400;font-size:0.75rem">#${s.roll || '—'}</span></h3>
        <p>Std ${s.class} | ${s.stream} | Year: ${s.year}</p>
        ${latest ? `<span class="badge ${getGrade(latest.pct).c}">${latest.exam}: ${latest.pct}%</span>` : '<span class="badge badge-none">No Results Record</span>'}
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
        <button class="btn btn-gold btn-sm" onclick="goEnterMarks('${s.id}')">✏️ Edit Marks</button>
        <button class="btn btn-red btn-sm" onclick="deleteStudent('${s.id}')">🗑 Delete</button>
      </div>
    </div>`;
  }).join('') : '<div class="empty">No students found. Use Add New Student form above!</div>';
}

export function renderResultsList(state) {
  const fc = document.getElementById('rClass')?.value || '';
  const fs = document.getElementById('rStream')?.value || '';
  const fe = document.getElementById('rExam')?.value || '';
  const fn = (document.getElementById('rName')?.value || '').toLowerCase();
  
  const resList = Object.values(state.results).filter(r => {
    const stu = state.students[r.studentId] || {};
    return (!fc || stu.class === fc) && (!fs || stu.stream === fs) && (!fe || r.exam === fe) && (!fn || stu.name?.toLowerCase().includes(fn));
  }).sort((a, b) => b.pct - a.pct);
  
  const el = document.getElementById('resultsList');
  if (!el) return;
  
  el.innerHTML = resList.length ? resList.map(r => {
    const stu = state.students[r.studentId] || { name: 'Unknown', roll: '', class: '', stream: '' };
    return `<div class="stu-item">
      <div class="stu-info" style="flex:1">
        <h3>${stu.name} <span style="color:var(--gray);font-weight:400;font-size:0.75rem">#${stu.roll || '—'}</span></h3>
        <p>Std ${stu.class} ${stu.stream} | ${r.exam}</p>
        <span class="badge ${getGrade(r.pct).c}">${r.grade} — ${r.pct}% &nbsp;${r.passed ? '<span class="pass">✓ PASS</span>' : '<span class="fail">✗ FAIL</span>'}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
        <div style="font-size:1.2rem;font-weight:900;color:var(--gold-glow)">${r.pct}%</div>
        <div class="btn-row" style="margin-top:0">
          <button class="btn btn-gold btn-sm" onclick="viewSlip('${r.id}')">📄 Slip</button>
          <button class="btn btn-red btn-sm" onclick="deleteResult('${r.id}')">🗑</button>
        </div>
      </div>
    </div>`;
  }).join('') : '<div class="empty">No results found matching search filters.</div>';
}

export function renderLeaderboardList(state) {
  const fc = document.getElementById('lClass')?.value || '';
  const fs = document.getElementById('lStream')?.value || '';
  const fe = document.getElementById('lExam')?.value || '';
  
  const resList = Object.values(state.results).filter(r => {
    const stu = state.students[r.studentId] || {};
    return (!fc || stu.class === fc) && (!fs || stu.stream === fs) && (!fe || r.exam === fe);
  }).sort((a, b) => b.pct - a.pct);
  
  const el = document.getElementById('leaderboardList');
  if (!el) return;
  
  el.innerHTML = resList.length ? resList.map((r, i) => {
    const stu = state.students[r.studentId] || { name: 'Unknown', class: '', stream: '' };
    return `<div class="rank-card rank-${i + 1}">
      <div class="rank-num">${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '#' + (i + 1)}</div>
      <div style="flex:1">
        <div style="font-weight:700;font-size:0.95rem">${stu.name}</div>
        <div style="font-size:0.75rem;color:var(--gray)">Std ${stu.class} ${stu.stream} | ${r.exam}</div>
      </div>
      <div style="text-align:right">
        <div style="font-size:1.2rem;font-weight:900;color:var(--gold-glow)">${r.pct}%</div>
        <span class="badge ${getGrade(r.pct).c}">${r.grade}</span>
      </div>
    </div>`;
  }).join('') : '<div class="empty">No entries found for leaderboard. Try adjusting filters.</div>';
}

export function renderApprovalsTab(state) {
  const pendingEl = document.getElementById('pendingList');
  if (pendingEl) {
    const list = Object.entries(state.pendingRequests);
    const badgeEl = document.getElementById('pendingBadge');
    if (badgeEl) {
      badgeEl.textContent = list.length;
      badgeEl.style.display = list.length ? 'inline-block' : 'none';
    }
    
    pendingEl.innerHTML = list.length ? list.map(([key, p]) => `
      <div class="stu-item">
        <div class="stu-info">
          <h3>${p.name}</h3>
          <p>${p.phone} | Std ${p.cls} ${p.stream}</p>
          <span class="badge badge-none">Pending Approval</span>
        </div>
        <div class="btn-row" style="margin-top:0">
          <button class="btn btn-green btn-sm" onclick="approveReq('${key}')">✔ Approve</button>
          <button class="btn btn-red btn-sm" onclick="rejectReq('${key}')">✕ Reject</button>
        </div>
      </div>
    `).join('') : '<div class="empty">No pending approval requests.</div>';
  }

  const stuListEl = document.getElementById('portalStudentList');
  if (stuListEl) {
    const list = Object.entries(state.portalStudents);
    stuListEl.innerHTML = list.length ? list.map(([key, s]) => `
      <div class="stu-item">
        <div class="stu-info" style="display:flex;align-items:center;gap:12px">
          ${s.photo 
            ? `<img src="${s.photo}" style="width:40px;height:40px;border-radius:50%;object-fit:cover;border:1.5px solid var(--gold);filter:${s.avatarFilter || ''}"/>` 
            : `<div style="width:40px;height:40px;border-radius:50%;background:rgba(212,175,55,0.15);border:1.5px solid var(--gold);display:flex;align-items:center;justify-content:center;font-weight:800;color:var(--gold-text)">${s.name.charAt(0)}</div>`
          }
          <div>
            <h3 style="font-size:0.92rem">${s.name}</h3>
            <p>${s.phone} | Std ${s.cls} ${s.stream}</p>
          </div>
        </div>
        <button class="btn btn-red btn-sm" onclick="removePortalStu('${key}')">Revoke Credentials</button>
      </div>
    `).join('') : '<div class="empty">No approved student portal login profiles yet.</div>';
  }

  const lectureEl = document.getElementById('lectureAdminList');
  if (lectureEl) {
    const list = Object.entries(state.lectures).sort((a, b) => b[1].uploadedAt - a[1].uploadedAt);
    lectureEl.innerHTML = list.length ? list.map(([id, l]) => `
      <div class="stu-item">
        <div class="stu-info">
          <h3>📄 ${l.name}</h3>
          <p>Class: Std ${l.cls} | Subject: ${l.subject}</p>
        </div>
        <button class="btn btn-red btn-sm" onclick="removeLectureAdmin('${id}')">🗑 Delete File</button>
      </div>
    `).join('') : '<div class="empty">No lecture vault files uploaded yet.</div>';
  }
}
