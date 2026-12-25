const assert = require('assert');
const L = require('../logic.js');
const { MATHS, ENGLISH } = require('../questions.js');

for (const [name, bank] of Object.entries({ MATHS, ENGLISH })) bank.forEach((d, i) => {
  assert.strictEqual(d.questions.length, 10, `${name} day ${i + 1}`);
  d.questions.forEach(q => {
    assert(q.hint && q.why, q.q);
    if (q.type === 'c') assert.strictEqual(new Set(q.options).size, 4, q.q);
    const sum = q.q.match(/^(\d+) ([×÷]) (\d+) = \?$/);
    if (sum) assert.strictEqual(q.a, sum[2] === '×' ? sum[1] * sum[3] : sum[1] / sum[3], q.q);
  });
});

assert.strictEqual(L.appDay(new Date(2026, 11, 26, 5, 59)), '2026-12-25');
assert.strictEqual(L.appDay(new Date(2026, 11, 26, 6, 0)), '2026-12-26');
assert.strictEqual(L.nextDay('2026-12-31'), '2027-01-01');

let s = L.newSubject();
assert.strictEqual(L.submit(s, '2026-12-25', 7, 21), 'passed');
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

s = L.newSubject(); s.pos = 7; s.revisit = [3];
assert.strictEqual(L.status(s, '2027-01-05', 7).set, 3);
assert.strictEqual(L.submit(s, '2027-01-05', 7, 30), 'passed');
assert.strictEqual(L.status(s, '2027-01-06', 7).state, 'waiting');

const full = v => ({ results: Object.fromEntries([...Array(30).keys()].map(i => [i, { first: v, passed: true }])) });
assert(L.giftEarned({ maths: full(24), english: full(24) }));
assert(!L.giftEarned({ maths: full(21), english: full(24) }));
assert.strictEqual(L.completedDays({ maths: full(24), english: full(24) }), 30);
console.log('All tests passed');
