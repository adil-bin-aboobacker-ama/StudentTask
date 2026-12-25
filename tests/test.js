const assert = require('assert');
const L = require('../logic.js');
const { MATHS, ENGLISH } = require('../questions.js');
const mathsCategories = ['Multiplication', 'Division', 'Word problem', 'Triangles'];
const englishCategories = ['Reading passage', 'Grammar', 'Vocabulary', 'Sentence building'];

assert.strictEqual(L.normalizeStudentName(''), '');
assert.strictEqual(L.normalizeStudentName('   '), '');
assert.strictEqual(L.normalizeStudentName('  Learner  '), 'Learner');
assert.strictEqual(L.normalizeStudentName('x'.repeat(30)), 'x'.repeat(30));
assert.strictEqual(L.normalizeStudentName('x'.repeat(31)), '');
assert.strictEqual(L.reportDate(new Date(2026, 11, 25)), '25 Dec 2026');

assert.strictEqual(MATHS.length, 30);
assert.strictEqual(ENGLISH.length, 30);
const passages = ENGLISH.map(day => day.passage);
assert.strictEqual(new Set(passages).size, passages.length, 'English passages must be unique');
for (const [name, bank] of Object.entries({ MATHS, ENGLISH })) {
  const identity = q => q.type === 'o' ? q.a : q.q;
  const existing = new Set(bank.slice(0, 7).flatMap(d => d.questions.map(identity)));
  const added = bank.slice(7).flatMap(d => d.questions.map(identity));
  assert.strictEqual(new Set(added).size, added.length, `${name} has repeated new questions`);
  added.forEach(q => assert(!existing.has(q), `${name} repeats an earlier question: ${q}`));
  bank.forEach((d, i) => {
  assert.strictEqual(d.questions.length, 10, `${name} day ${i + 1}`);
  d.questions.forEach(q => {
    assert(q.hint && q.why, q.q);
    assert((name === 'MATHS' ? mathsCategories : englishCategories).includes(q.category), `${name} category: ${q.q}`);
    if (q.type === 'c') {
      assert.strictEqual(q.options.length, 4, q.q);
      assert.strictEqual(new Set(q.options).size, 4, q.q);
    }
    if (name === 'MATHS' && q.type === 'n') assert(Number.isInteger(q.a), q.q);
    const sum = q.q.match(/^(\d+) ([×÷]) (\d+) = \?$/);
    if (sum) assert.strictEqual(q.a, sum[2] === '×' ? sum[1] * sum[3] : sum[1] / sum[3], q.q);
  });
  if (name === 'ENGLISH') {
    assert(d.passage, `English day ${i + 1} needs a passage`);
    assert.strictEqual(d.questions.filter(q => q.category === 'Reading passage').length, 4);
    assert.strictEqual(d.questions.filter(q => q.category === 'Grammar' || q.category === 'Vocabulary').length, 4);
    assert.strictEqual(d.questions.filter(q => q.category === 'Sentence building').length, 2);
  }
  });
}
MATHS.slice(7).forEach((d, i) => {
  const counts = Object.fromEntries(mathsCategories.map(category => [
    category, d.questions.filter(q => q.category === category).length
  ]));
  assert.deepStrictEqual(counts, { Multiplication: 2, Division: 2, 'Word problem': 2, Triangles: 4 }, `Maths day ${i + 8}`);
});

assert.strictEqual(L.appDay(new Date(2026, 11, 26, 5, 59)), '2026-12-25');
assert.strictEqual(L.appDay(new Date(2026, 11, 26, 6, 0)), '2026-12-26');
assert.strictEqual(L.nextDay('2026-12-31'), '2027-01-01');
assert.deepStrictEqual(L.MILESTONES, [3, 6, 9, 12, 15, 18, 21, 24, 27, 30]);
assert.strictEqual(L.starsForScore(20), 0);
assert.strictEqual(L.starsForScore(21), 1);
assert.strictEqual(L.starsForScore(27), 2);
assert.strictEqual(L.starsForScore(30), 3);

let s = L.newSubject();
assert.strictEqual(L.submit(s, '2026-12-25', 7, 21), 'passed');
assert.strictEqual(s.results[0].stars, 1);
assert.strictEqual(L.status(s, '2026-12-25', 7).state, 'locked');
assert.strictEqual(L.status(s, '2026-12-26', 7).set, 1);
assert.strictEqual(L.submit(s, '2026-12-26', 7, 18), 'retry');
assert.strictEqual(L.submit(s, '2026-12-26', 7, 18), 'tomorrow');
assert.strictEqual(L.status(s, '2026-12-26', 7).state, 'tomorrow');
assert.strictEqual(L.submit(s, '2026-12-27', 7, 18), 'retry');
assert.strictEqual(L.submit(s, '2026-12-27', 7, 18), 'moveon');
assert.deepStrictEqual(s.revisit, [1]);
assert.strictEqual(s.pos, 2);
assert.strictEqual(s.results[1].first, 18);

s = L.newSubject();
assert.strictEqual(L.submit(s, '2026-12-25', 7, 24), 'passed');
assert.strictEqual(s.results[0].stars, 2);
s = L.newSubject();
assert.strictEqual(L.submit(s, '2026-12-25', 7, 30), 'passed');
assert.strictEqual(s.results[0].stars, 3);
assert.strictEqual(L.totalStars({ maths: s, english: { results: { old: { passed: true } } } }), 4);

let streak = L.recordStreak(null, '2026-12-25');
assert.deepStrictEqual(streak, { days: 1, lastDay: '2026-12-25' });
streak = L.recordStreak(streak, '2026-12-25');
assert.strictEqual(streak.days, 1);
streak = L.recordStreak(streak, '2026-12-26');
assert.strictEqual(streak.days, 2);
assert.strictEqual(L.currentStreak(streak, '2026-12-27'), 2);
assert.strictEqual(L.currentStreak(streak, '2026-12-28'), 0);
streak = L.recordStreak(streak, '2026-12-28');
assert.strictEqual(streak.days, 1);

s = L.newSubject(); s.pos = 7; s.revisit = [3];
assert.strictEqual(L.status(s, '2027-01-05', 7).set, 3);
assert.strictEqual(L.submit(s, '2027-01-05', 7, 30), 'passed');
assert.strictEqual(L.status(s, '2027-01-06', 7).state, 'waiting');

const full = v => ({ results: Object.fromEntries([...Array(30).keys()].map(i => [i, { first: v, passed: true }])) });
assert(L.giftEarned({ maths: full(24), english: full(24) }));
assert(!L.giftEarned({ maths: full(21), english: full(24) }));
assert.strictEqual(L.completedDays({ maths: full(24), english: full(24) }), 30);
console.log('All tests passed');
