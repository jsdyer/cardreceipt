<section id="monthly-cap" aria-labelledby="month-title">
  <div class="cap-heading">
    <h2 id="month-title">Points or cash back?</h2>
    <a href="{{ASSET_PREFIX}}monthly-cap/" class="solo-link">Open monthly calculator ↗</a>
  </div>
  <p class="separate">An independent example. Compare the same $12,000 in four months or twelve. The cards here have their own terms.</p>
  <form id="monthly-test" autocomplete="off" hidden novalidate>
    <div id="cap-picks" role="group" aria-label="Try fictional spending patterns">
      <span class="eyebrow">Examples</span>
    </div>
    <div class="cap-board">
      <div class="cap-plot">
        <div class="plot-head">
          <h3>Spending under one limit</h3>
          <span id="limit"></span>
        </div>
        <div class="legend"><span>Bonus rate</span><span>Over cap → base rate</span></div>
        <div id="plot" role="group" aria-label="Select a month for its shared cap breakdown"></div>
        <div class="month-data">
          <p id="month-summary" role="status"></p>
          <a href="#cap-rows" id="month-edit">Edit this month ↓</a>
        </div>
      </div>
      <section class="cap-ticket" aria-label="Rewards after fees">
        <p class="eyebrow">One year · CAD after fees</p>
        <h3 id="cap-result" role="status"></h3>
        <p id="cap-detail"></p>
        <dl class="ticket-lines">
          <div><dt>Points value</dt><dd id="point-net"></dd></div>
          <div><dt>Cash back</dt><dd id="cash-net"></dd></div>
        </dl>
        <p id="even"></p>
        <p id="cap-spending"></p>
      </section>
    </div>
    <div class="cap-tools">
      <a href="#cap-grid">Edit monthly amounts ↓</a>
      <a href="#cap-settings" id="settings-link">Change rates &amp; fees ↓</a>
      <button type="button" id="cap-print">Print / PDF</button>
    </div>
    <p id="cap-error" role="alert" hidden></p>
    <div class="uncertainty">
      <label>For uncertain stores
        <select name="assume"><option value="yes">Count toward cap</option><option value="no">Earn base only</option></select>
      </label>
      <p id="cap-both"></p>
    </div>
    <div class="cap-table-wrap" id="cap-grid">
      <div class="line">
        <h3>Monthly purchases in dollars</h3>
        <a href="#cap-result">See result ↑</a>
      </div>
      <p>Use the first two columns for any two groups that share the same rate and cap, such as groceries and dining. The cap resets each calendar month. Count each dollar once.</p>
      <p>Put unsure stores in <strong>Unsure</strong>. <strong>Base</strong> earns base points. The cash card pays its flat rate on all these purchases. <strong>Excluded</strong> earns nothing on either card.</p>
      <div class="row-actions">
        <button type="button" data-months="0">Clear spending</button>
        <button type="button" id="copy-jan">Repeat January all year</button>
        <button type="button" id="undo" hidden>Undo replacement</button>
      </div>
      <div class="sheet">
        <div class="sheet-head" aria-hidden="true">
          <span>Month</span><span>Groceries</span><span>Dining</span><span>Unsure</span><span>Base</span><span>Excluded</span><span>Over cap</span>
        </div>
        <div id="cap-rows"></div>
      </div>
      <div class="line">
        <strong id="year-total"></strong>
        <a href="#cap-result">See result ↑</a>
      </div>
    </div>
    <fieldset id="cap-settings">
      <legend>Rates &amp; annual costs</legend>
      <p>Use a full year of fees, including any monthly charges. Enter the combined cost of all additional cards separately. Both cards use the same purchases.</p>
      <div class="cap-terms">
        <div>
          <h3>Points card</h3>
          <label>Shared monthly limit ($)<input name="cap" inputmode="decimal"></label>
          <label>Bonus points per dollar<input name="boost" inputmode="decimal"></label>
          <label>Base points per dollar<input name="floor" inputmode="decimal"></label>
          <label>Canadian cents per point<input name="worth" inputmode="decimal"></label>
          <label>Primary annual fee ($)<input name="fee" inputmode="decimal"></label>
          <label>Extra cards per year ($)<input name="extra" inputmode="decimal"></label>
        </div>
        <div>
          <h3>Cash back card</h3>
          <label>Flat cash back (%)<input name="flat" inputmode="decimal"></label>
          <label>Primary annual fee ($)<input name="otherFee" inputmode="decimal"></label>
          <label>Extra cards per year ($)<input name="otherExtra" inputmode="decimal"></label>
          <p class="small">For a point value, divide the credit in cents by the points used. A $40 credit for 5,000 points works out to 0.8¢ per point.</p>
          <button type="button" id="cap-reset">Restore fictional rates &amp; fees</button>
        </div>
      </div>
      <a href="#monthly-cap">Back to comparison ↑</a>
    </fieldset>
  </form>
  <p class="print-only" id="print-assumptions"></p>
  <div class="cap-notes">
    <h3>Check the agreement</h3>
    <p>The examples use fictional cards. For a real example of a shared limit, see the <a href="https://www.americanexpress.com/en-ca/services/ways-to-pay/recurring-bills/">Cobalt terms from American Express Canada</a>. Eligible food purchases share a monthly limit. Check which merchants qualify, when purchases post and when the limit resets.</p>
    <p>Confirm <a href="https://www.canada.ca/en/financial-consumer-agency/services/credit-cards/choose-credit-card.html">rewards and cardholder fees with the FCAC guide</a>. Both references checked December 22, 2026. This comparison assumes full repayment. It omits interest, welcome offers, refunds, other bonus rates and transaction rounding.</p>
    <p>Enter amounts only. Keep card numbers and personal details out. Figures stay in this tab. A printout or PDF includes your amounts and terms. Examples change spending only. Changing pages discards edits.</p>
  </div>
</section>
