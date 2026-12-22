import {yearByMonth} from '../web/monthly.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const terms={cap:'2500',boost:5,floor:1,worth:1,fee:99,flat:3.75,otherFee:0};
const series=n=>Array.from({length:12},(_,i)=>[i<n?12000/n:0,0,0]);
test('monthly rather than annual cap can reverse the result',()=>{
 const flat=yearByMonth(series(12),terms,true),lumpy=yearByMonth(series(4),terms,true);
 assert.equal(flat.points,60000);assert.equal(lumpy.points,52000);assert.equal(flat.delta,5100);assert.equal(lumpy.delta,-2900);
 assert.equal(lumpy.overflow,200000);
});
test('unknown merchant can change only the remaining eligible portion',()=>{
 const a=series(6);a[0]=[2000,1100,20];
 const yes=yearByMonth(a,terms,true),no=yearByMonth(a,terms,false);
 assert.equal(yes.total,no.total);assert.equal(yes.points-no.points,2000);
 assert.equal(yes.overflow,60000);assert.equal(no.overflow,0);
 assert.throws(()=>yearByMonth(a.slice(0,10),terms,false));
 assert.throws(()=>yearByMonth(a,{...terms,cap:-5},false));
});

test('a second category and uncertain spending draw from one monthly limit', () => {
  const ledger = series(0);
  ledger[0] = [1800, 400, 50, 600, 25];
  ledger[1] = [100, 0, 0, 500, 0];
  const yes = yearByMonth(ledger, terms, true);
  const no = yearByMonth(ledger, terms, false);
  assert.equal(yes.total, 347500);
  assert.equal(yes.boosted, 310000);
  assert.equal(yes.normal, 35000);
  assert.equal(yes.skipped, 2500);
  assert.equal(yes.overflow, 30000);
  assert.equal(no.overflow, 0);
  assert.equal(no.points, 15450);
  assert.equal(yes.points, 15850);
  assert.equal(yes.cashGross, 12938);
  assert.equal(no.cashGross, yes.cashGross);
  assert.equal(yes.level.points, 17050);
  assert.equal(yes.level.net - yes.net, 1200);
});

test('level comparison respects all twelve caps, including exact and zero cases', () => {
  const ledger = series(12);
  ledger[0] = [32000, 0, 0];
  const high = yearByMonth(ledger, terms, true);
  assert.equal(high.level.points, 30000 * 5 + 13000);
  const zero = yearByMonth(ledger, { ...terms, cap: 0 }, true);
  assert.equal(zero.net, zero.level.net);
  assert.equal(zero.boosted, 0);
  const exact = yearByMonth(series(12), { ...terms, cap: 1000 }, true);
  assert.equal(exact.overflow, 0);
  assert.equal(exact.level.net, exact.net);
});

test('fees stay separate, spending exclusions apply to both cards and spending can be zero', () => {
  const ledger = series(0);
  ledger[2] = [0, 0, 0, 0, 150];
  const r = yearByMonth(ledger, { ...terms, extra: 50, otherExtra: 24.14 }, true);
  assert.equal(r.total, 15000);
  assert.equal(r.points, 0);
  assert.equal(r.net, -14900);
  assert.equal(r.alternative, -2414);
  assert.equal(r.delta, -12486);
  assert.equal(yearByMonth(series(0), terms, true).total, 0);
  assert.throws(() => yearByMonth(ledger, { ...terms, otherExtra: 'x' }, true));
  ledger[2][4] = -.01;
  assert.throws(() => yearByMonth(ledger, terms, true));
});

test('annual point and cash values retain precision until the final rounding', () => {
  const ledger = series(0);
  ledger[0] = [.01, 0, 0];
  ledger[1] = [.01, 0, 0];
  const r = yearByMonth(ledger, { ...terms, boost: 12.5, flat: 25, worth: 2 }, true);
  assert.equal(r.gross, 1);
  assert.equal(r.cashGross, 1);
  assert.equal(r.points, .25);
  assert.equal(yearByMonth(ledger, { ...terms, boost: .0001 }, true).points, .000002);
});

test('a merchant classification alone can change the lead for the same budget', () => {
  const ledger = Array.from({ length: 12 }, () => [600, 250, 0, 150, 0]);
  const yes = yearByMonth(ledger, terms, true);
  const no = yearByMonth(ledger, terms, false);
  assert.equal(yes.points, 60000);
  assert.equal(no.points, 48000);
  assert.equal(yes.delta, 5100);
  assert.equal(no.delta, -6900);
  assert.equal(yes.alternative, no.alternative);
});
