// Hypothetical amounts in Canadian dollars, with point values in Canadian cents.
// Add eligible categories here. The uncapped "Other purchases" row is automatic.
export const categories = [
  { id: 'groceries', label: 'Groceries', monthly: 500 },
  { id: 'dining', label: 'Restaurants', monthly: 200 },
  { id: 'fuel', label: 'Fuel', monthly: 60 },
  { id: 'transit', label: 'Transit', monthly: 40 },
  { id: 'bills', label: 'Recurring bills', monthly: 200 }
];
export const spending = { other: 500, balance: 0, months: 12 };

// Rates are percentages or points per dollar. Omitted rates use the base.
// A cap concerns dollars of eligible spending per year in that one category.
export const cards = {
  a: {
    kind: 'cash', base: 1.5, pointValue: 1, rates: {}, caps: {},
    apr: 20, fee: 0, additional: 0, waive: false, bonus: 0, threshold: 0, window: 3
  },
  b: {
    kind: 'points', base: 1, pointValue: 1,
    rates: { groceries: 3, dining: 2, fuel: 2, transit: 2 },
    caps: { groceries: 5000 },
    apr: 12, fee: 99, additional: 0, waive: false, bonus: 150, threshold: 3000, window: 3
  }
};

// Input precision and upper bounds, independent of the starter scenario.
export const limits = {
  dollars: { min: 0, max: 1_000_000, digits: 2 },
  apr: { min: 0, max: 100, digits: 2 },
  rate: { min: 0, max: 100, digits: 4 },
  pointValue: { min: 0, max: 100, digits: 4 },
  months: { min: 1, max: 12, digits: 0 }
};

// Independent monthly comparison. All fees represent a full year in CAD.
// The first two spending columns draw from the same cap. The remaining
// columns represent unsure merchants, base purchases and excluded amounts.
export const seasonal = {
  terms: { cap: 2500, boost: 5, floor: 1, worth: 1, fee: 99, extra: 0, flat: 3.75, otherFee: 0, otherExtra: 0 },
  examples: [
    { id: 4, label: '$3,000 × 4', active: 4, row: [3000, 0, 0, 0, 0] },
    { id: 12, label: '$1,000 × 12', active: 12, row: [1000, 0, 0, 0, 0] },
    { id: 6, label: 'Uncertain store', active: 12, row: [600, 150, 250, 0, 0] },
    { id: 2, label: 'Shared limit', active: 12, row: [2000, 750, 0, 125, 25] }
  ]
};
