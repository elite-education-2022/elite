// Performance Analytics & Badges Service

// Available Virtual Badges Config
export const BADGES = [
  { id: 'elite_scholar', title: 'Elite Scholar', desc: 'Achieve an A+ grade in any full-term exam', icon: '🏆' },
  { id: 'math_genius', title: 'Math Genius', desc: 'Score 90% or above in Mathematics', icon: '📐' },
  { id: 'science_wizard', title: 'Science Wizard', desc: 'Score 90% or above in Science/Physics', icon: '🧪' },
  { id: 'exam_warrior', title: 'Exam Warrior', desc: 'Complete 3 or more tests in the portal', icon: '⚔️' },
  { id: 'steady_climber', title: 'Steady Climber', desc: 'Pass all registered test subjects', icon: '⛰️' },
  { id: 'perfect_100', title: 'Perfect Score', desc: 'Get full marks (100%) in any individual test', icon: '💯' }
];

// Computes student insights (strengths, improvement fields) based on marks
export function getStudentInsights(phoneKey, portalMarks, resultsList) {
  const marks = Object.values(portalMarks).filter(m => m.phoneKey === phoneKey);
  const formalResults = Object.values(resultsList).filter(r => r.studentPhoneKey === phoneKey); // or lookup by matching student ID if linked
  
  if (!marks.length) {
    return {
      strength: 'None recorded yet',
      target: 'Complete your first practice test to gather insights',
      avgPct: 0
    };
  }

  // Calculate subject averages
  const subjectsData = {};
  let totalScore = 0;
  let totalMax = 0;

  marks.forEach(m => {
    if (!subjectsData[m.subject]) {
      subjectsData[m.subject] = { obt: 0, max: 0 };
    }
    subjectsData[m.subject].obt += m.score;
    subjectsData[m.subject].max += m.maxMarks;
    totalScore += m.score;
    totalMax += m.maxMarks;
  });

  const subjectAverages = Object.keys(subjectsData).map(subj => {
    const pct = (subjectsData[subj].obt / subjectsData[subj].max) * 100;
    return { subject: subj, pct };
  });

  // Sort subject averages to identify top and bottom performing subjects
  subjectAverages.sort((a, b) => b.pct - a.pct);
  
  const topSubj = subjectAverages[0];
  const bottomSubj = subjectAverages[subjectAverages.length - 1];

  let strength = 'Consistent effort across all areas';
  let target = 'Maintain your study schedule';

  if (topSubj && topSubj.pct >= 75) {
    strength = `Excelling in ${topSubj.subject} (${Math.round(topSubj.pct)}%)`;
  } else if (topSubj) {
    strength = `Performing best in ${topSubj.subject} (${Math.round(topSubj.pct)}%)`;
  }

  if (bottomSubj && bottomSubj.pct < 60) {
    target = `Focus on reinforcing concepts in ${bottomSubj.subject}`;
  } else if (bottomSubj && subjectAverages.length > 1) {
    target = `Aim to raise ${bottomSubj.subject} scores above ${Math.round(bottomSubj.pct)}%`;
  }

  return {
    strength,
    target,
    avgPct: Math.round((totalScore / totalMax) * 100)
  };
}

// Determines which badges a student has unlocked based on marks and formal results
export function checkUnlockedBadges(phoneKey, portalMarks, studentResults) {
  const marks = Object.values(portalMarks).filter(m => m.phoneKey === phoneKey);
  const unlocked = new Set();

  if (!marks.length) return unlocked;

  // 1. Exam Warrior (>= 3 tests)
  if (marks.length >= 3) {
    unlocked.add('exam_warrior');
  }

  // 2. Perfect Score (score === maxMarks)
  const hasPerfect = marks.some(m => m.score === m.maxMarks && m.maxMarks > 0);
  if (hasPerfect) {
    unlocked.add('perfect_100');
  }

  // Check subject-specific marks
  marks.forEach(m => {
    const subjLower = m.subject.toLowerCase();
    const pct = (m.score / m.maxMarks) * 100;

    // 3. Math Genius (Math score >= 90%)
    if (subjLower.includes('math') && pct >= 90) {
      unlocked.add('math_genius');
    }

    // 4. Science Wizard (Science/Physics >= 90%)
    if ((subjLower.includes('science') || subjLower.includes('physics')) && pct >= 90) {
      unlocked.add('science_wizard');
    }
  });

  // 5. Steady Climber (No failures, all marks >= 35%)
  const allPassed = marks.every(m => (m.score / m.maxMarks) * 100 >= 35);
  if (allPassed) {
    unlocked.add('steady_climber');
  }

  // 6. Elite Scholar (Any full-term grade in results list is 'A+')
  const hasAPlus = studentResults.some(r => r.grade === 'A+');
  if (hasAPlus) {
    unlocked.add('elite_scholar');
  }

  return unlocked;
}
