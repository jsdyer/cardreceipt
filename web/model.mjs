import { categories, limits } from './config.mjs';

// Parse numbers as typed. In particular a blank cap is different from $0.
export function parse(value, unit, optional = false) {
  const text = String(value ?? '').trim();
  if (!text && optional) return null;
  const { min, max, digits } = limits[unit];
  const number = Number(text);
  if (!/^(?:\d+\.?\d*|\.\d+)$/.test(text) || (text.split('.')[1]?.length ?? 0) > digits ||
      number < min || number > max) {
    throw new RangeError('Enter ' + (digits ? 'a number' : 'a whole number') + ' from ' + min +
      ' to ' + max.toLocaleString('en-CA') + (digits ? ' with up to ' + digits + ' decimal places.' : '.'));
  }
  return number;
}

// Keep the ledger in integer cents. Round each category once, half up,
// after combining its accelerated and base portions at full precision.
const scaled = (value, unit) => BigInt(Math.round(value * 10 ** limits[unit].digits));
const cents = value => Number(scaled(parse(value, 'dollars'), 'dollars'));
const round = (amount, divisor) => Number((amount + divisor / 2n) / divisor);
const rate = value => scaled(parse(value, 'rate'), 'rate');

export function calculate(spending, card, groups = categories) {
  if (!['cash', 'points'].includes(card.kind)) throw new RangeError('Choose points or cash back.');
  const pointValue = scaled(card.kind === 'cash' ? 1 : parse(card.pointValue, 'pointValue'), 'pointValue');
  const base = rate(card.base);
  const rows = [...groups, { id: 'other', label: 'Other purchases' }].map(({ id, label }) => {
    const spend = 12 * cents(spending[id]);
    const limit = id === 'other' ? null : parse(card.caps[id], 'dollars', true);
    const custom = id === 'other' ? null : parse(card.rates[id], 'rate', true);
    const eligible = limit === null ? spend : Math.min(cents(limit), spend);
    const excess = spend - eligible;
    const earn = BigInt(eligible) * (custom === null ? base : rate(custom)) + BigInt(excess) * base;
    const reward = round(earn * pointValue, 100n * rate(1) * scaled(1, 'pointValue'));
    return { id, label, spend, custom, limit, excess, reward };
  });
  const annual = rows.reduce((sum, row) => sum + row.spend, 0);
  const rewards = rows.reduce((sum, row) => sum + row.reward, 0);
  const interest = round(BigInt(cents(spending.balance)) * scaled(parse(card.apr, 'apr'), 'apr') *
    BigInt(parse(spending.months, 'months')), 1200n * scaled(1, 'apr'));
  const primary = cents(card.fee), additional = cents(card.additional ?? 0);
  const fee = primary + additional;
  const qualifying = (annual / 12) * parse(card.window, 'months');
  const threshold = cents(card.threshold);
  const offered = cents(card.bonus);
  const bonus = qualifying >= threshold ? offered : 0;
  const ongoing = rewards - fee - interest;
  const first = ongoing + bonus + (card.waive ? primary : 0);
  return { rows, annual, rewards, interest, fee, primary, additional, qualifying, threshold, offered, bonus, first, ongoing };
}

export function comparison(a, b) {
  const gap = Math.abs(a - b);
  if (!gap) return 'Both cards have the same net value.';
  const higher = a > b ? 'Card A' : 'Card B';
  return higher + (Math.max(a, b) < 0 ? ' costs ' : ' comes out ') + money(gap) +
    (Math.max(a, b) < 0 ? ' less.' : ' ahead.');
}

const cad = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' });
export const money = value => cad.format(value / 100);

// A horizon uses one first year and the same ongoing terms in every later
// year. No new spending, interest or compounding assumptions are introduced.
export const maxYears = 10;
export function cumulative(result, years) {
  if (!Number.isInteger(years) || years < 1 || years > maxYears) {
    throw new RangeError('Choose a whole number of years from 1 to ' + maxYears + '.');
  }
  const waiver = result.first - result.ongoing - result.bonus;
  return {
    rewards: result.rewards * years,
    bonus: result.bonus,
    fee: result.fee * years - waiver,
    interest: result.interest * years,
    purchases: result.annual * years,
    net: result.first + (years - 1) * result.ongoing
  };
}
