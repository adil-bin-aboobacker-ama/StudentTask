const KEY = 'studyBuddy.v1';
const SUBJECTS = { maths: { name: 'Maths', data: MATHS }, english: { name: 'English', data: ENGLISH } };
let store = load();
const app = document.getElementById('app');

function load() {
  try { const saved = JSON.parse(localStorage.getItem(KEY)); if (saved) return saved; } catch (e) {}
  return { subjects: { maths: newSubject(), english: newSubject() }, queue: [], url: '', pin: '' };
}
function save() { localStorage.setItem(KEY, JSON.stringify(store)); }

function el(tag, props = {}, ...kids) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids.filter(k => k !== null && k !== undefined && k !== false));
  return node;
}
const button = (text, onclick, cls = '') => el('button', { textContent: text, onclick, className: cls, type: 'button' });
const show = (...nodes) => { app.replaceChildren(...nodes.filter(Boolean)); scrollTo(0, 0); };
const shuffle = list => list.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(p => p[1]);

function home() {
  const today = appDay(new Date());
  const cards = Object.entries(SUBJECTS).map(([id, sub]) => {
    const st = status(store.subjects[id], today, sub.data.length);
    const text = {
      locked: 'Well done for today. The next task opens at 6 am.',
      tomorrow: 'Both tries used. Try again after 6 am.',
      waiting: 'All available days are done. More are coming.',
      finished: 'All 30 days finished!'
    }[st.state];
    return el('section', { className: 'card' },
      el('h2', { textContent: sub.name }),
      st.state === 'ready'
        ? button(`Start Day ${st.set + 1}${st.retry ? ' (retry)' : ''}`, () => quiz(id), 'primary')
        : el('p', { textContent: text }));
  });
  const done = completedDays(store.subjects), pct = firstPercent(store.subjects);
  show(
    el('h1', { textContent: 'Study Buddy' }),
    ...cards,
    el('section', { className: 'card' },
      el('h2', { textContent: 'My badges' }),
      el('div', { className: 'badges' }, ...MILESTONES.map(m =>
        el('div', { className: 'badge' + (done >= m ? ' won' : '') },
          el('span', { textContent: done >= m ? ['⭐', '🏅', '🏆', '👑'][MILESTONES.indexOf(m)] : '🔒' }),
          el('small', { textContent: `${m} days` })))),
      el('p', { textContent: `Days completed: ${done}` + (pct === null ? '' : ` · First-try score: ${pct}%`) }),
      giftEarned(store.subjects) && el('p', { className: 'win', textContent: '🎁 You earned the surprise gift! Show this to your parents.' })),
    button('Parent settings', settings, 'link'));
}

function quiz(id) {
  const sub = SUBJECTS[id], st = status(store.subjects[id], appDay(new Date()), sub.data.length);
  if (st.state !== 'ready') return home();
  const set = sub.data[st.set];
  const readers = [];
  const cards = set.questions.map((q, i) => {
    const card = el('section', { className: 'card' }, el('p', { className: 'q', textContent: `${i + 1}. ${q.q}` }));
    if (st.retry) card.append(el('p', { className: 'hint', textContent: 'Hint: ' + q.hint }));
    if (q.type === 'n') {
      const input = el('input', { inputMode: 'numeric', autocomplete: 'off', placeholder: 'Type the number' });
      card.append(input);
      readers.push(() => { const v = input.value.replace(/[,\s°₹]/g, ''); return v === '' ? null : Number(v) === q.a; });
    } else if (q.type === 'c') {
      let picked = null;
      const opts = shuffle(q.options).map(text => button(text, e => {
        picked = text;
        opts.forEach(b => b.classList.toggle('picked', b === e.currentTarget));
      }, 'option'));
      card.append(el('div', { className: 'options' }, ...opts));
      readers.push(() => picked === null ? null : picked === q.options[0]);
    } else {
      const words = q.a.split(' ').map(w => w.replace(/[.?]$/, ''));
      let bank = shuffle(words.map((w, k) => ({ w, k })));
      if (bank.map(x => x.w).join(' ') === words.join(' ')) bank.reverse();
      const chosen = [];
      const line = el('div', { className: 'line' }), pool = el('div', { className: 'options' });
      const draw = () => {
        line.replaceChildren(...chosen.map(x => button(x.w, () => { chosen.splice(chosen.indexOf(x), 1); draw(); }, 'option picked')));
        pool.replaceChildren(...bank.filter(x => !chosen.includes(x)).map(x => button(x.w, () => { chosen.push(x); draw(); }, 'option')));
      };
      draw();
      card.append(line, pool);
      readers.push(() => chosen.length < words.length ? null : chosen.map(x => x.w).join(' ') === words.join(' '));
    }
    return card;
  });
  const warn = el('p', { className: 'warn' });
  show(
    button('← Home', home, 'link'),
    el('h1', { textContent: `${sub.name}: Day ${st.set + 1}` }),
    set.passage && el('section', { className: 'card passage', textContent: set.passage }),
    ...cards, warn,
    button('Submit', () => {
      const answers = readers.map(r => r());
      if (answers.includes(null)) { warn.textContent = 'Please answer every question first.'; return; }
      finish(id, st.set, answers);
    }, 'primary'));
}

function finish(id, setNo, right) {
  const sub = SUBJECTS[id], s = store.subjects[id], today = appDay(new Date());
  const score = right.filter(Boolean).length * MARKS;
  const before = completedDays(store.subjects);
  const outcome = submit(s, today, sub.data.length, score);
  if (!outcome) return home();
  if (outcome !== 'retry') queueReport(sub.name, setNo, score, outcome);
  save(); sendReports();
  const newBadge = MILESTONES.find(m => before < m && completedDays(store.subjects) >= m);
  const reveal = outcome === 'passed' || outcome === 'moveon';
  const message = {
    passed: 'You passed! 🎉',
    retry: 'Not yet. Read the hints and try once more.',
    tomorrow: 'Good effort. Try again after 6 am tomorrow.',
    moveon: 'Read the answers below. We will come back to this one later.'
  }[outcome];
  show(
    el('section', { className: 'card' },
      el('h1', { textContent: `${score} / 30` }),
      el('p', { textContent: message }),
      newBadge && el('p', { className: 'win', textContent: `🏅 New badge: ${newBadge} days!` })),
    ...sub.data[setNo].questions.map((q, i) => el('section', { className: 'card ' + (right[i] ? 'right' : 'wrong') },
      el('p', { className: 'q', textContent: `${right[i] ? '✓' : '✗'} ${i + 1}. ${q.q}` }),
      reveal
        ? el('p', { textContent: `Answer: ${q.type === 'c' ? q.options[0] : q.a}. ${q.why}` })
        : (!right[i] && el('p', { className: 'hint', textContent: 'Hint: ' + q.hint })))),
    outcome === 'retry' ? button('Try again', () => quiz(id), 'primary') : null,
    button('Home', home));
}

function queueReport(subject, setNo, score, outcome) {
  const result = { passed: 'Passed', tomorrow: 'Not passed, will try again tomorrow', moveon: 'Not passed after all tries, marked to revisit' }[outcome];
  store.queue.push({
    subject: `Study Buddy: ${subject} Day ${setNo + 1} - ${result}`,
    text: [`Finished: ${new Date().toLocaleString('en-IN')}`, `${subject}, Day ${setNo + 1}`, `Last score: ${score}/30 (pass mark ${PASS})`,
      `Result: ${result}`, `Days completed (both subjects): ${completedDays(store.subjects)}`,
      `First-try score so far: ${firstPercent(store.subjects)}%`].join('\n')
  });
}

let sending = false;
async function sendReports() {
  if (sending || !store.url || !navigator.onLine) return;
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
  const url = el('input', { value: store.url, placeholder: 'https://script.google.com/macros/s/.../exec' });
  const note = el('p', { textContent: `Reports waiting to be sent: ${store.queue.length}` });
  show(
    button('← Home', home, 'link'),
    el('h1', { textContent: 'Parent settings' }),
    el('section', { className: 'card' },
      el('p', { textContent: 'Email report link (from Google Apps Script)' }), url,
      button('Save and send a test email', async () => {
        store.url = url.value.trim();
        store.queue.push({ subject: 'Study Buddy test', text: 'The email report is working.' });
        save(); await sendReports();
        note.textContent = store.queue.length ? 'Not sent. Check the link and internet.' : 'Sent. Check the inbox.';
      }, 'primary'), note),
    button('Erase all progress', () => {
      if (!confirm('Erase all progress?')) return;
      store.subjects = { maths: newSubject(), english: newSubject() }; store.queue = []; save(); home();
    }));
}

addEventListener('online', sendReports);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { sendReports(); if (app.querySelector('.badges')) home(); } });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
home(); sendReports();
