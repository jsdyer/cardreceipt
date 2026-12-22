import { parse } from './model.mjs';

const dollars = value => Math.round(parse(value, 'dollars') * 100);
const factor = value => BigInt(Math.round(parse(value, 'rate') * 10000));
const round = (n, unit) => Number((n + unit / 2n) / unit);

// Retain the original three-column input contract. The optional fourth column
// shares the first column’s cap and the fifth earns nothing on either card.
// Each amount enters exactly one bucket. Arithmetic is in integer cents.
export function yearByMonth(months, terms, accept) {
  if (months.length !== 12) throw Error('Enter all twelve calendar months.');
  const ceiling = dollars(terms.cap);
  const bonus = factor(terms.boost), base = factor(terms.floor), cash = factor(terms.flat);
  const value = BigInt(Math.round(parse(terms.worth, 'pointValue') * 10000));
  const fees = dollars(terms.fee) + dollars(terms.extra ?? 0);
  const cashFees = dollars(terms.otherFee) + dollars(terms.otherExtra ?? 0);
  const rows = months.map(([eligible, maybe, ordinary, shared = 0, excluded = 0]) => {
    const fixed = dollars(eligible) + dollars(shared);
    const uncertain = dollars(maybe), other = dollars(ordinary), skipped = dollars(excluded);
    const total = fixed + uncertain + other + skipped;
    const qualified = fixed + (accept ? uncertain : 0);
    const boosted = Math.min(qualified, ceiling), overflow = qualified - boosted;
    return { total, boosted, overflow, skipped, normal: total - boosted - skipped, qualified, uncertain };
  });
  const sum = key => rows.reduce((a, r) => a + r[key], 0);
  const total = sum('total'), boosted = sum('boosted'), normal = sum('normal'), skipped = sum('skipped');
  const rewardable = total - skipped;
  const calculate = accelerated => {
    const earned = BigInt(accelerated) * bonus + BigInt(rewardable - accelerated) * base;
    const gross = round(earned * value, 10000000000n);
    return { gross, points: Number(earned) / 1e6, net: gross - fees };
  };
  const result = calculate(boosted);
  const cashGross = round(BigInt(rewardable) * cash, 1000000n);
  const alternative = cashGross - cashFees;
  // A level distribution fills at most twelve caps. A whole number of
  // cents can always be spread within one cent of equal across all months.
  const level = calculate(Math.min(ceiling * 12, sum('qualified')));
  return {
    rows, total, boosted, normal, skipped, fees, cashFees, cashGross, ceiling, ...result,
    overflow: sum('overflow'), uncertain: sum('uncertain'), alternative,
    delta: result.net - alternative, level: { ...level, delta: level.net - alternative }
  };
}
