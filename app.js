const KEY = 'studyBuddy.v1';
const DRAFT_PREFIX = 'studyBuddy.draft.v1';
const HISTORY_APP = 'studyBuddy';
const SUBJECTS = { maths: { name: 'Maths', data: MATHS }, english: { name: 'English', data: ENGLISH } };
let store = load();
const app = document.getElementById('app');
let currentScreen = null;

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved) {
      saved.streak = saved.streak || { days: 0, lastDay: null };
      saved.name = normalizeStudentName(saved.name);
      return saved;
    }
  } catch (e) {}
  return { name: '', subjects: { maths: newSubject(), english: newSubject() }, queue: [], url: '', pin: '', streak: { days: 0, lastDay: null } };
}
function save() { localStorage.setItem(KEY, JSON.stringify(store)); }
function draftKey(subject, setNo, day, attempt) {
  return `${DRAFT_PREFIX}.${subject}.${setNo}.${day}.${attempt}`;
}
function loadDraft(key, length) {
  try {
    const draft = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(draft) && draft.length === length) return draft;
  } catch (e) {}
  return Array(length).fill(null);
}
function clearDrafts() {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const key = localStorage.key(i);
    if (key && key.indexOf(DRAFT_PREFIX + '.') === 0) localStorage.removeItem(key);
  }
}

function el(tag, props = {}, ...kids) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids.filter(k => k !== null && k !== undefined && k !== false));
  return node;
}
const button = (text, onclick, cls = '') => el('button', { textContent: text, onclick, className: cls, type: 'button' });
const show = (...nodes) => { app.replaceChildren(...nodes.filter(Boolean)); scrollTo(0, 0); };
const shuffle = list => list.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
function setHistoryScreen(screen, replace = false) {
  const state = { app: HISTORY_APP, screen };
  if (replace) history.replaceState(state, '');
  else history.pushState(state, '');
}
function openScreen(screen, render, replace = false) {
  setHistoryScreen(screen, replace);
  currentScreen = screen;
  render();
}
function goHome() {
  const state = history.state;
  if (state && state.app === HISTORY_APP && state.screen !== 'home') history.back();
  else home();
}
function restoreScreen(event) {
  const state = event.state;
  if (!state || state.app !== HISTORY_APP) return;
  if (currentScreen === 'name') return;
  if (state.screen === 'home' && currentScreen === 'home') {
    history.back();
    return;
  }
  if (state.screen !== 'home') history.replaceState({ app: HISTORY_APP, screen: 'home' }, '');
  home();
}
function groupQuestionCards(questions, cards) {
  const groups = [];
  questions.forEach((question, i) => {
    let group = groups[groups.length - 1];
    if (!group || group.category !== question.category) {
      group = { category: question.category, cards: [] };
      groups.push(group);
    }
    group.cards.push(cards[i]);
  });
  return groups.map(group => el('section', { className: 'question-group' },
    el('h2', { className: 'category-heading', textContent: group.category }),
    ...group.cards));
}

function nameScreen() {
  currentScreen = 'name';
  const input = el('input', {
    type: 'text',
    maxLength: 30,
    autocomplete: 'name',
    placeholder: 'Your name',
    'aria-label': 'Your name'
  });
  const message = el('p', { className: 'warn', role: 'status' });
  const start = button('Start', () => {
    const name = normalizeStudentName(input.value);
    if (!name) {
      message.textContent = 'Enter a name of 1 to 30 characters.';
      input.focus();
      return;
    }
    store.name = name;
    save();
    setHistoryScreen('home', true);
    home();
    sendReports();
  }, 'primary');
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') start.click();
  });
  show(
    el('header', { className: 'welcome' },
      el('p', { className: 'eyebrow', textContent: 'Your learning league' }),
      el('h1', { textContent: 'What is your name?' }),
      el('p', { className: 'welcome-copy', textContent: 'Let’s get your learning league started!' })),
    el('section', { className: 'card name-card' },
      el('label', {}, 'Your name', input),
      message, start));
  input.focus();
}

function home() {
  currentScreen = 'home';
  const today = appDay(new Date());
  const cards = Object.entries(SUBJECTS).map(([id, sub]) => {
    const st = status(store.subjects[id], today, sub.data.length);
    const passed = Object.values(store.subjects[id].results).filter(result => result.passed).length;
    const text = {
      locked: 'Well done for today. The next task opens at 6 am.',
      tomorrow: 'Both tries used. Try again after 6 am.',
      waiting: 'All available days are done. More are coming.',
      finished: 'All 30 days finished!'
    }[st.state];
    const progress = el('progress', { className: 'progress', max: sub.data.length, value: passed });
    progress.setAttribute('aria-label', `${sub.name} progress`);
    const icon = el('span', { className: 'subject-icon', textContent: id === 'maths' ? '🔢' : '📚' });
    icon.setAttribute('aria-hidden', 'true');
    return el('section', { className: `card subject-card ${id}` },
      el('div', { className: 'subject-heading' },
        icon,
        el('div', {},
          el('h2', { textContent: sub.name }),
          el('p', { className: 'muted', textContent: id === 'maths' ? 'Numbers, shapes and problem solving' : 'Reading, grammar and sentences' }))),
      el('div', { className: 'progress-label' },
        el('span', { textContent: 'Your progress' }),
        el('span', { textContent: `${passed} of ${sub.data.length} sets passed` })),
      progress,
      st.state === 'ready'
        ? button(`${st.retry ? 'Retry this match' : 'Play today’s match'} · Day ${st.set + 1}`, () => openScreen('quiz', () => quiz(id)), `primary ${id}-button`)
        : el('p', { className: 'status-note', textContent: text }));
  });
  const done = completedDays(store.subjects), pct = firstPercent(store.subjects);
  const nextBadge = MILESTONES.find(m => done < m);
  const badgeIcons = ['🥉', '🥈', '🥇', '🏆', '🏆', '🏆', '🏆', '🏆', '🏆', '🏆'];
  show(
    el('header', { className: 'welcome' },
      el('p', { className: 'eyebrow', textContent: 'Study Buddy · Your learning league' }),
      el('h1', { textContent: `Hi, ${store.name}!` }),
      el('p', { className: 'welcome-copy', textContent: 'Ready for today’s match? Every practice gets you closer to your goal!' }),
      el('div', { className: 'match-stats' },
        el('p', { className: 'stat-chip', textContent: `⭐ ${totalStars(store.subjects)} total stars` }),
        el('p', { className: 'stat-chip', textContent: `🔥 ${currentStreak(store.streak, today)}-day streak` }))),
    ...cards,
    el('section', { className: 'card badges-card' },
      el('p', { className: 'eyebrow', textContent: 'Trophy cabinet' }),
      el('h2', { textContent: 'Match-day trophies' }),
      el('div', { className: 'badges' }, ...MILESTONES.map((m, i) =>
        el('div', { className: `badge${done >= m ? ' won' : ''}${m === nextBadge ? ' next' : ''}` },
          el('span', { textContent: badgeIcons[i] }),
          el('small', { textContent: `${m} days` }),
          el('small', { className: 'badge-status', textContent: done >= m ? 'Won' : m === nextBadge ? 'Next up' : 'Locked' })))),
      el('p', { className: 'muted', textContent: `Days completed: ${done}` + (pct === null ? '' : ` · First-try score: ${pct}%`) }),
      giftEarned(store.subjects) && el('p', { className: 'win', textContent: '🎁 You earned the surprise gift! Show this to your parents.' })),
    el('footer', { className: 'home-footer' }, button('⚙ Parent settings', settings, 'link')));
}

function quiz(id) {
  currentScreen = 'quiz';
  const sub = SUBJECTS[id], today = appDay(new Date());
  const st = status(store.subjects[id], today, sub.data.length);
  if (st.state !== 'ready') return goHome();
  const set = sub.data[st.set];
  const key = draftKey(id, st.set, today, st.attemptNo);
  const answers = loadDraft(key, set.questions.length);
  const readers = [], cards = [], savedMarks = [];
  const answered = el('strong');
  const quizProgress = el('progress', { className: 'progress quiz-progress', max: set.questions.length, value: 0 });
  quizProgress.setAttribute('aria-label', 'Questions answered');
  const updateAnswerUI = () => {
    const count = readers.filter(reader => reader && reader.isComplete()).length;
    answered.textContent = `Answered ${count} of ${set.questions.length}`;
    quizProgress.value = count;
    savedMarks.forEach((mark, i) => { mark.hidden = !readers[i].isComplete(); });
  };
  const persistAnswer = (i, answer) => {
    answers[i] = answer;
    localStorage.setItem(key, JSON.stringify(answers));
    updateAnswerUI();
  };
  let submitButton;

  set.questions.forEach((q, i) => {
    const savedMark = el('span', { className: 'saved-mark', textContent: '✓ Saved' });
    savedMark.hidden = true;
    savedMarks.push(savedMark);
    const card = el('section', { className: `card question-card ${id}` },
      el('div', { className: 'question-meta' },
        el('p', { className: 'question-number', textContent: `Question ${i + 1}` }),
        savedMark),
      el('p', { className: 'q', textContent: q.q }));
    if (st.retry) card.append(el('p', { className: 'hint', textContent: 'Hint: ' + q.hint }));
    if (q.type === 'n') {
      const input = el('input', { inputMode: 'numeric', autocomplete: 'off', placeholder: 'Type the number' });
      if (typeof answers[i] === 'string' || typeof answers[i] === 'number') input.value = String(answers[i]);
      card.append(input);
      const reader = {
        isComplete: () => input.value.trim() !== '',
        read: () => {
          const value = input.value.replace(/[,\s°₹]/g, '');
          return value === '' ? null : Number(value) === q.a;
        },
        save: () => persistAnswer(i, input.value.trim() === '' ? null : input.value)
      };
      readers.push(reader);
      input.addEventListener('input', reader.save);
    } else if (q.type === 'c') {
      let picked = typeof answers[i] === 'string' ? answers[i] : null;
      const opts = shuffle(q.options).map(text => button(text, e => {
        picked = text;
        opts.forEach(b => b.classList.toggle('picked', b === e.currentTarget));
        readers[i].save();
      }, 'option'));
      opts.forEach(b => b.classList.toggle('picked', b.textContent === picked));
      card.append(el('div', { className: 'options' }, ...opts));
      readers.push({
        isComplete: () => picked !== null,
        read: () => picked === null ? null : picked === q.options[0],
        save: () => persistAnswer(i, picked)
      });
    } else {
      const words = q.a.split(' ').map(w => w.replace(/[.?]$/, ''));
      const pieces = words.map((w, k) => ({ w, k }));
      let bank = shuffle(pieces.slice());
      if (bank.map(x => x.w).join(' ') === words.join(' ')) bank.reverse();
      const chosen = Array.isArray(answers[i])
        ? answers[i].map(k => pieces.find(piece => piece.k === k)).filter(Boolean)
        : [];
      const line = el('div', { className: 'line' }), pool = el('div', { className: 'options' });
      const draw = () => {
        line.replaceChildren(...chosen.map(x => button(x.w, () => {
          chosen.splice(chosen.indexOf(x), 1);
          draw();
          readers[i].save();
        }, 'option picked')));
        pool.replaceChildren(...bank.filter(x => !chosen.includes(x)).map(x => button(x.w, () => {
          chosen.push(x);
          draw();
          readers[i].save();
        }, 'option')));
      };
      const reader = {
        isComplete: () => chosen.length === words.length,
        read: () => chosen.length < words.length ? null : chosen.map(x => x.w).join(' ') === words.join(' '),
        save: () => persistAnswer(i, chosen.map(x => x.k))
      };
      draw();
      card.append(line, pool);
      readers.push(reader);
    }
    card.append(button('Save & Next', () => {
      readers[i].save();
      if (i + 1 < cards.length) cards[i + 1].scrollIntoView({ behavior: 'smooth', block: 'start' });
      else submitButton.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 'secondary save-next'));
    cards.push(card);
  });
  const warn = el('p', { className: 'warn', role: 'status' });
  submitButton = button('Submit match', () => {
    const missing = readers.findIndex(reader => !reader.isComplete());
    if (missing !== -1) {
      warn.textContent = 'Save an answer for every question before submitting.';
      cards[missing].scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    finish(id, st.set, readers.map(reader => reader.read()), key);
  }, `primary ${id}-button submit-match`);
  updateAnswerUI();
  const groups = groupQuestionCards(set.questions, cards);
  show(
    el('nav', { className: 'screen-nav' }, button('← Home', goHome, 'link')),
    el('header', { className: 'screen-heading' },
      el('p', { className: 'eyebrow', textContent: `${sub.name} match` }),
      el('h1', { textContent: `Match Day ${st.set + 1}` }),
      el('p', { className: 'muted', textContent: `${set.questions.length} questions · Every point counts!` })),
    el('section', { className: 'card quiz-status' },
      answered,
      quizProgress),
    set.passage && el('section', { className: 'card passage', textContent: set.passage }),
    ...groups, warn, submitButton);
}

function finish(id, setNo, right, draft) {
  const sub = SUBJECTS[id], s = store.subjects[id], today = appDay(new Date());
  const score = right.filter(Boolean).length * MARKS;
  const before = completedDays(store.subjects);
  const outcome = submit(s, today, sub.data.length, score);
  if (!outcome) return goHome();
  localStorage.removeItem(draft);
  if (outcome === 'passed') store.streak = recordStreak(store.streak, today);
  if (outcome !== 'retry') queueReport(sub.name, setNo, score, outcome);
  save(); sendReports();
  setHistoryScreen('result', true);
  currentScreen = 'result';
  const newBadge = MILESTONES.find(m => before < m && completedDays(store.subjects) >= m);
  const earnedStars = outcome === 'passed' ? starsForScore(score) : 0;
  const reveal = outcome === 'passed' || outcome === 'moveon';
  const set = sub.data[setNo];
  const reviewCards = set.questions.map((q, i) => el('section', { className: 'card ' + (right[i] ? 'right' : 'wrong') },
    el('p', { className: 'q', textContent: `${right[i] ? '✓' : '✗'} ${i + 1}. ${q.q}` }),
    reveal
      ? el('p', { textContent: `Answer: ${q.type === 'c' ? q.options[0] : q.a}. ${q.why}` })
      : (!right[i] && el('p', { className: 'hint', textContent: 'Hint: ' + q.hint }))));
  const reviewGroups = groupQuestionCards(set.questions, reviewCards);
  const message = {
    passed: 'Goal! You won the match! 🎉',
    retry: 'Not yet! Read the hints and play again.',
    tomorrow: 'Good effort! Your next match opens at 6 am tomorrow.',
    moveon: 'Match complete! We’ll revisit this one after the other days.'
  }[outcome];
  show(
    el('nav', { className: 'screen-nav' }, button('← Home', goHome, 'link')),
    el('section', { className: `card result-card ${outcome}` },
      el('p', { className: 'eyebrow', textContent: 'Match result' }),
      el('h1', { textContent: `${score} Points` }),
      el('p', { textContent: message }),
      earnedStars && el('p', { className: 'stars-earned', textContent: `⭐ You earned ${earnedStars} star${earnedStars === 1 ? '' : 's'}!` }),
      newBadge && el('p', { className: 'win', textContent: `🏆 New trophy: ${newBadge} days!` })),
    el('h2', { className: 'review-heading', textContent: 'Match review' }),
    set.passage && el('section', { className: 'card passage', textContent: set.passage }),
    ...reviewGroups,
    outcome === 'retry' ? button('Try again', () => openScreen('quiz', () => quiz(id), true), `primary ${id}-button`) : null,
    button('← Back to Home', goHome, 'home-action'));
}

function queueReport(subject, setNo, score, outcome) {
  const result = { passed: 'Passed', tomorrow: 'Not passed, will try again tomorrow', moveon: 'Not passed after all tries, marked to revisit' }[outcome];
  const finished = new Date(), date = reportDate(finished);
  store.queue.push({
    subject: `${store.name} - ${date} - ${subject} Report`,
    text: [store.name, date, subject, '', `Finished: ${finished.toLocaleString('en-IN')}`, `${subject}, Day ${setNo + 1}`, `Last score: ${score}/30 (pass mark ${PASS})`,
      `Result: ${result}`, `Days completed (both subjects): ${completedDays(store.subjects)}`,
      `First-try score so far: ${firstPercent(store.subjects)}%`].join('\n')
  });
}

let sending = false;
async function sendReports() {
  if (sending || !normalizeStudentName(store.name) || !store.url || !navigator.onLine) return;
  sending = true;
  try {
    while (store.queue.length) {
      const res = await fetch(store.url, { method: 'POST', body: JSON.stringify(store.queue[0]) });
      if ((await res.json()).ok !== true) break;
      store.queue.shift(); save();
    }
  } catch (e) { /* stays in the queue and is tried again later */ }
  sending = false;
}

function settings() {
  if (store.pin) { if (prompt('Parent PIN') !== store.pin) return; }
  else {
    const pin = prompt('Create a parent PIN');
    if (!pin) return;
    store.pin = pin; save();
  }
  setHistoryScreen('settings');
  currentScreen = 'settings';
  const url = el('input', { value: store.url, placeholder: 'https://script.google.com/macros/s/.../exec' });
  const nameInput = el('input', {
    type: 'text',
    maxLength: 30,
    autocomplete: 'name',
    value: store.name,
    placeholder: 'Student name',
    'aria-label': 'Student name'
  });
  const nameNote = el('p', { className: 'muted', role: 'status' });
  const note = el('p', { textContent: `Reports waiting to be sent: ${store.queue.length}` });
  show(
    el('nav', { className: 'screen-nav' }, button('← Home', goHome, 'link')),
    el('header', { className: 'screen-heading' },
      el('p', { className: 'eyebrow', textContent: 'For grown-ups' }),
      el('h1', { textContent: 'Parent settings' })),
    el('section', { className: 'card settings-card' },
      el('label', {}, 'Student name', nameInput),
      button('Save name', () => {
        const name = normalizeStudentName(nameInput.value);
        if (!name) {
          nameNote.className = 'warn';
          nameNote.textContent = 'Enter a name of 1 to 30 characters.';
          nameInput.focus();
          return;
        }
        store.name = name;
        nameInput.value = name;
        save();
        nameNote.className = 'win';
        nameNote.textContent = 'Student name saved.';
      }, 'primary'),
      nameNote,
      el('p', { textContent: 'Email report link (from Google Apps Script)' }), url,
      button('Save and send a test email', async () => {
        store.url = url.value.trim();
        const date = reportDate(new Date());
        store.queue.push({
          subject: `${store.name} - ${date} - Test Report`,
          text: [store.name, date, 'Test Report', '', 'The email report is working.'].join('\n')
        });
        save(); await sendReports();
        note.textContent = store.queue.length ? 'Not sent. Check the link and internet.' : 'Sent. Check the inbox.';
      }, 'primary'), note),
    button('Erase all progress', () => {
      if (!confirm('Erase all progress?')) return;
      clearDrafts();
      store.subjects = { maths: newSubject(), english: newSubject() };
      store.queue = [];
      store.streak = { days: 0, lastDay: null };
      save(); goHome();
    }, 'danger'));
}

addEventListener('online', sendReports);
addEventListener('popstate', restoreScreen);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { sendReports(); if (app.querySelector('.badges')) home(); } });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
const firstScreen = normalizeStudentName(store.name) ? 'home' : 'name';
history.replaceState({ app: HISTORY_APP, screen: firstScreen }, '');
if (firstScreen === 'home') home(); else nameScreen();
sendReports();
