import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cards, categories, spending } from '../web/config.mjs';
import { calculate, comparison, cumulative, money, parse } from '../web/model.mjs';

const example = { ...spending, ...Object.fromEntries(categories.map(g => [g.id, g.monthly])) };
const empty = { ...spending, other: 0, ...Object.fromEntries(categories.map(g => [g.id, 0])) };
const { a, b } = cards;

test('the annual fee reverses the headline after the introductory bonus expires', () => {
  const cash = calculate(example, a);
  const points = calculate(example, b);
  assert.equal(cash.annual, 1800000);
  assert.equal(cash.rewards, 27000);
  assert.equal(points.rewards, 31600);
  assert.equal(points.rows.find(r => r.id === 'groceries').excess, 100000);
  assert.equal(points.rows.find(r => r.id === 'groceries').reward, 16000);
  assert.equal(points.bonus, 15000);
  assert.equal(points.first, 36700);
  assert.equal(points.ongoing, 21700);
  assert.equal(comparison(cash.first, points.first), 'Card B comes out $97.00 ahead.');
  assert.equal(comparison(cash.ongoing, points.ongoing), 'Card A comes out $53.00 ahead.');
});

test('interest uses average balance, purchase APR and months, independently of purchases', () => {
  const full = { ...example, balance: 1000 };
  assert.equal(calculate(full, a).ongoing, 7000);
  assert.equal(calculate(full, b).ongoing, 9700);
  const partial = calculate({ ...empty, balance: 505, months: 3 }, { ...a, apr: 19.99 });
  assert.equal(partial.interest, 2524);
  assert.equal(money(partial.first), '-$25.24');
  assert.equal(calculate({ ...full, months: 1 }, a).interest, 1667);
  assert.equal(calculate({ ...full, months: 1 }, { ...a, apr: 0 }).interest, 0);
});

test('zero custom rates, zero caps and unlimited caps mean different things', () => {
  const spend = { ...empty, groceries: 100, dining: 100, other: 100 };
  const card = { ...b, rates: { groceries: 3, dining: 0 } };
  const unlimited = calculate(spend, { ...card, caps: { groceries: '' } });
  assert.equal(unlimited.rewards, 4800);
  const capped = calculate(spend, { ...card, caps: { groceries: 0 } });
  assert.equal(capped.rewards, 2400);
  const partial = calculate(spend, { ...card, caps: { groceries: 500, dining: 500 } });
  assert.equal(partial.rewards, 4100);
});

test('each category rounds half up after both portions, with fractional cents per point', () => {
  const spend = { ...empty, groceries: 1 };
  assert.equal(calculate(spend, { ...b, caps: { groceries: 1 }, pointValue: .5 }).rewards, 7);
  // $0.50 at 3% and $11.50 at 1% sum to exactly $0.13 instead of $0.02 + $0.12.
  assert.equal(calculate(spend, { ...b, caps: { groceries: .5 } }).rewards, 13);
  assert.equal(calculate(spend, { ...b, caps: { groceries: .25 } }).rewards, 13);
  assert.equal(calculate(spend, { ...b, pointValue: 0 }).rewards, 0);
  assert.equal(calculate(spend, { ...a, pointValue: 0 }).rewards, 18);
});

test('bonus threshold is inclusive and fee waiver applies only in year one', () => {
  const spend = { ...empty, other: 1000 };
  const qualifies = calculate(spend, { ...b, waive: true });
  const misses = calculate(spend, { ...b, waive: true, threshold: '3000.01' });
  assert.equal(qualifies.first, 27000);
  assert.equal(misses.first, 12000);
  assert.equal(qualifies.ongoing, misses.ongoing);
  assert.equal(qualifies.ongoing, 2100);
  assert.equal(calculate(empty, b).first, -9900);
  assert.equal(calculate(empty, { ...b, threshold: 0 }).bonus, 15000);
});

test('a new category earns the base unless the card specifies its own rate', () => {
  const groups = [...categories, { id: 'pharmacy', label: 'Pharmacy', monthly: 100 }];
  const spend = { ...empty, pharmacy: 100 };
  assert.equal(calculate(spend, a, groups).rewards, 1800);
  const card = { ...a, rates: { pharmacy: 5 }, caps: { pharmacy: 200 } };
  const result = calculate(spend, card, groups);
  assert.equal(result.rewards, 2500);
  assert.equal(result.rows.length, groups.length + 1);
});

test('equal and negative net values are explicit', () => {
  assert.match(comparison(0, 0), /same net value/);
  assert.equal(comparison(-100, -200), 'Card A costs $1.00 less.');
  assert.equal(comparison(-200, -100), 'Card B costs $1.00 less.');
});

test('invalid entries are rejected instead of silently reducing earnings', () => {
  for (const value of ['', ' ', -1, '0x10', '1,000', '12.345', 'Infinity', NaN, 1_000_001]) {
    assert.throws(() => parse(value, 'dollars'), RangeError);
  }
  assert.equal(parse('  .25 ', 'rate'), .25);
  assert.equal(parse('', 'rate', true), null);
  assert.equal(parse(0, 'rate', true), 0);
  assert.throws(() => calculate(example, { ...a, kind: 'miles' }), RangeError);
  assert.throws(() => calculate(example, { ...a, apr: 101 }), RangeError);
  for (const months of [0, 1.5, 13]) {
    assert.throws(() => calculate({ ...example, months }, a), RangeError);
    assert.throws(() => calculate(example, { ...b, window: months }), RangeError);
  }
});

test('a one-time offer can change the cumulative leader as fees repeat', () => {
  const cash = calculate(example, a);
  const points = calculate(example, b);
  assert.equal(cumulative(points, 1).net, points.first);
  assert.equal(cumulative(points, 2).net - cumulative(cash, 2).net, 4400);
  assert.equal(cumulative(points, 3).net - cumulative(cash, 3).net, -900);
  assert.deepEqual(cumulative(points, 3), {
    net: 80100, purchases: 5400000, rewards: 94800, bonus: 15000, fee: 29700, interest: 0
  });
  for (const years of [0, 2.5, 11]) assert.throws(() => cumulative(points, years), RangeError);
});

test('only the first fee is waived and interest repeats even without purchases', () => {
  const points = calculate({ ...empty, balance: 1000 }, { ...b, waive: true });
  const ten = cumulative(points, 10);
  assert.equal(ten.fee, 9 * 9900);
  assert.equal(ten.interest, 10 * 12000);
  assert.equal(ten.bonus, 0);
  assert.equal(ten.net, -ten.fee - ten.interest);
});

test('additional cards stay chargeable during a primary waiver and repeat each year', () => {
  const s = calculate(example, { ...b, waive: true, additional: 25.25 });
  assert.equal(s.fee, 12425);
  assert.equal(s.first, 44075);
  assert.equal(s.ongoing, 19175);
  assert.equal(cumulative(s, 3).fee, 27375);
  assert.throws(() => calculate(example, { ...b, additional: '' }));
});
