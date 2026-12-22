# Card Receipt

[Compare Canadian credit card rewards, fees and interest](https://coolcode.ca/cardreceipt/) · By Jeffrey Dyer

Enter a typical month of purchases and the terms of two cards. Each receipt shows what you would keep in Canadian dollars after rewards, the applicable welcome bonus, the annual fee and estimated interest. The starter cards are fictional. There are no live offers, rankings or endorsements.

<!-- coolcode:guide -->
At $1,500 a month, the example points card leads by $97 in year one. Select Ongoing year and the cash back card leads by $53. Enter a $1,000 average balance for 12 months to see how the lower example purchase rate changes the result.
<!-- /coolcode:guide -->

## Compare your own terms

1. Split monthly purchases into categories. Count each dollar once. Move a purchase to Other purchases if it earns the card’s base rate on both cards. To exclude a category from rewards on one card, give it a rate of zero and leave its cap blank.
2. Select **Edit terms** on either receipt. Enter the annual fee in dollars and purchase APR as a percentage. Select cash back or points. Changing the type keeps the numbers, so check each rate in its new units.
3. Enter the base rate and any category overrides. For points, enter points per dollar and a redemption value in Canadian cents per point. For example, $40 divided by 5,000 points is 0.8¢ per point. To count a welcome bonus of 10,000 such points, enter $80.
4. Set the bonus, minimum spending and number of qualifying months. Use a bonus of zero if you are ineligible. Check the first-year waiver only if the full annual fee is waived.
5. Enter $0 for the average balance if you pay in full. Otherwise use an average interest-bearing purchase balance and how many months you carry it. Compare **First year** with **Ongoing year**. A negative value means costs exceed rewards.
6. Choose **Over time** and select a year from 1 through 10. The letters show the leader in cumulative net value at each year-end. For the examples, Card B leads by $44 after two years. After three years, Card A leads by $9 ($810 vs. $801). A tie shows an equal sign.
7. Open the category breakdown to review the rates, amounts above caps, bonus threshold and estimated interest inputs. **Print / PDF** includes both receipts and the yearly breakdown for the selected comparison. **Restore examples** discards your changes.

## How the estimate works

The same month repeats 12 times. For each category the amount up to its annual spending cap earns the specified rate. Any excess earns the base rate. Blank rates use the base. Blank caps are unlimited and a zero cap puts all spending at the base. Other purchases always earn the base.

Cash back is dollars spent times the percentage divided by 100. The dollar value of points is dollars spent times points per dollar times Canadian cents per point divided by 100. The model combines both portions of a category before rounding to the nearest cent, with half cents rounded up. The receipts sum those rounded category amounts.

- **Interest** uses the average interest-bearing balance times the purchase APR as a percentage times months carried divided by 1,200. This simple estimate is rounded once to cents and repeats each year.
- **First year** adds the welcome bonus when monthly purchases times the qualifying months reach or exceed the minimum. All entered spending qualifies. A zero minimum always qualifies. Subtract estimated interest and the annual fee unless waived.
- **Ongoing year** subtracts estimated interest and the annual fee from rewards. No first-year benefits carry over.
- **Over time** combines one first year with the remaining ongoing years. Spending, category limits, rates, fees and the interest estimate repeat each year. The first-year waiver and welcome bonus apply once. The estimate uses cents and does not discount future amounts.
- **Net percentage** divides net value by purchases for the same period and multiplies by 100. It is omitted for zero purchases.

The $18,000 example earns $270 on Card A at 1.5%. Card B earns 3 points per dollar on the first $5,000 of groceries, 1 on the remaining $1,000, 2 on $3,600 of restaurants, fuel and transit, and 1 on $8,400 of other spending including bills. At one cent per point, that is $316. Spending $4,500 in three months clears the $3,000 threshold. Adding $150 and subtracting $99 gives $367 in year one. Later years yield $217 before interest. At a $1,000 average balance for 12 months, simple interest of $200 and $120 leaves $70 and $97 respectively in an ongoing year.

Actual costs depend on payment dates, grace periods, compounding, merchant coding, transaction rounding, eligibility and redemption conditions. Check monthly or shared caps separately. The estimate excludes cash advances, balance transfers, insurance, non-cash perks and other fees. This is a planning illustration. Confirm terms with each issuer.

## Canadian references and privacy

The Financial Consumer Agency of Canada explains [how to value rewards and fees](https://www.canada.ca/en/financial-consumer-agency/services/credit-cards/choose-credit-card.html) and [how interest affects purchases](https://www.canada.ca/en/financial-consumer-agency/services/credit-cards/use-credit-responsibly.html). Its [credit card comparison tool](https://itools-ioutils.fcac-acfc.gc.ca/ccct-occc/searchfilter-eng.aspx) lists offers. References checked December 18, 2026. No product rates are imported.

Use amounts only. Never enter a card number, account identifier or other personal details. Calculations run in memory in your browser. No calculator entries are saved or transmitted. The shared CoolCode visit counter receives no financial figures. Printed or saved copies include your spending and terms.

For other comparisons, see [Account Check](https://coolcode.ca/accountcheck/) and [Currency Converter & Card Charge Comparison](https://coolcode.ca/fxreceipt/).

## Expand or customize

Edit `web/config.mjs` to change the default `spending`, the two `cards` or numerical `limits`. Amounts are in dollars with up to two decimals. APRs use up to two decimals. Reward rates and cents per point accept up to four. The input bounds limit each dollar entry to $1,000,000 and each rate or point value to 100. Keep dollar precision at two digits and totals within the safe integer range in cents when changing bounds.

To add a category, append `{ id: 'pharmacy', label: 'Pharmacy', monthly: 100 }` to `categories`. Use a unique lower-case ID distinct from other fields. Add `pharmacy: 5` to Card A's `rates` and `pharmacy: 200` to its `caps`. A pharmacy spend of $1,200 per year then earns $10 at 5% plus $15 at the 1.5% base. Card B automatically earns its own base. The spending form, editors, model and printed breakdown use the same category list. Review the worked amounts and test expectations after changing defaults.

There is no API key, scheduled job or data refresh. Review the external guidance manually in `web/index.html` and this guide before changing the review date. Run the offline build and tests with Node.js 24 and Python 3.12. Browser checks require Playwright.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

Open the local preview at [localhost](http://localhost:8000/). Recheck both year modes, the category breakdown and print preview. The shared visit counter is available on the CoolCode host. Publish source changes to `main` for the checked GitHub Pages workflow, leaving `dist/` untracked. Verify the live comparison at desktop and phone sizes.

Follow the [CoolCode release checklist](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) for catalogue changes. Review `tool.json` and the marked guide excerpt, sync the manifest and guide with `python3 scripts/sync_guides.py --with-manifests --tool cardreceipt` in the hub, then regenerate its README, audit, operations registry, Worker and sitemap. Verify deployment and the live catalogue.

## Monthly spending limits

The independent [monthly comparison](https://coolcode.ca/cardreceipt/#monthly-cap) tests one shared bonus bucket against a flat cash-back card. Enter 12 months of qualifying, uncertain and base-only purchases. The bonus portion is the smaller of each month’s eligible amount and its spending limit. The rest earns base points. Both eligibility scenarios show the difference after fees, excluding interest and sign-up offers. The $12,000 example earns 60,000 points evenly spread or 52,000 over four months. Amounts stay in the tab. The main two-card calculator retains its existing annual assumptions.
