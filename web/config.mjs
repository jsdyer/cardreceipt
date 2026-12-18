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
    apr: 20, fee: 0, waive: false, bonus: 0, threshold: 0, window: 3
  },
  b: {
    kind: 'points', base: 1, pointValue: 1,
    rates: { groceries: 3, dining: 2, fuel: 2, transit: 2 },
    caps: { groceries: 5000 },
    apr: 12, fee: 99, waive: false, bonus: 150, threshold: 3000, window: 3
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
