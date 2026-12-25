// Rules of the app, kept separate from the screens so they can be tested.
const PASS = 21, MARKS = 3, TOTAL_DAYS = 30, MILESTONES = [3, 7, 15, 30], GIFT = 80;

// A new day starts at 6 am.
function appDay(date) {
  const d = new Date(date.getTime() - 6 * 3600 * 1000);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-');
}
function nextDay(day) {
  const [y, m, d] = day.split('-').map(Number);
  return appDay(new Date(y, m - 1, d + 1, 12));
}
const newSubject = () => ({ pos: 0, revisit: [], attempts: [], set: null, openFrom: null, results: {} });

function status(s, today, total) {
  if (s.openFrom && today < s.openFrom) return { state: 'locked' };
  const set = s.pos < total ? s.pos : (s.revisit.length ? s.revisit[0] : null);
  if (set === null) return { state: total < TOTAL_DAYS ? 'waiting' : 'finished' };
  const attempts = s.set === set ? s.attempts : [];
  const todays = attempts.filter(a => a.day === today);
  if (todays.length >= 2) return { state: 'tomorrow', set };
  return { state: 'ready', set, retry: attempts.length > 0, attemptNo: todays.length + 1 };
}

// Records one finished attempt. Returns passed, retry, tomorrow or moveon.
function submit(s, today, total, score) {
  const now = status(s, today, total);
  if (now.state !== 'ready') return null;
  const set = now.set, isRevisit = s.pos >= total;
  if (s.set !== set) { s.set = set; s.attempts = []; }
  s.attempts.push({ day: today, score });
  const r = s.results[set] || (s.results[set] = { first: score, passed: false });
  const passed = score >= PASS;
  const todays = s.attempts.filter(a => a.day === today).length;
  const daysTried = new Set(s.attempts.map(a => a.day)).size;
  let outcome = 'retry';
  if (passed) outcome = 'passed';
  else if (todays >= 2) outcome = daysTried >= 2 ? 'moveon' : 'tomorrow';
  if (outcome === 'passed' || outcome === 'moveon') {
    if (passed) r.passed = true;
    if (isRevisit) s.revisit.shift();
    else { s.pos++; if (!passed) s.revisit.push(set); }
    s.set = null; s.attempts = []; s.openFrom = nextDay(today);
  }
  return outcome;
}

// Days on which both subjects have been passed.
function completedDays(subjects) {
  const [a, b] = Object.values(subjects).map(s => s.results);
  return Object.keys(a).filter(k => a[k].passed && b[k] && b[k].passed).length;
}
// First-attempt score so far, as a percentage.
function firstPercent(subjects) {
  const all = Object.values(subjects).flatMap(s => Object.values(s.results));
  if (!all.length) return null;
  return Math.floor(all.reduce((t, r) => t + r.first, 0) * 100 / (all.length * 30));
}
function giftEarned(subjects) {
  const full = Object.values(subjects).every(s => Object.keys(s.results).length >= TOTAL_DAYS);
  return full && firstPercent(subjects) >= GIFT;
}

if (typeof module !== 'undefined') module.exports = { PASS, MARKS, appDay, nextDay, newSubject, status, submit, completedDays, firstPercent, giftEarned };
