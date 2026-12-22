import { cards, categories, spending } from './config.mjs';
import { calculate, comparison, cumulative, maxYears, money, parse } from './model.mjs';

const byId = id => document.getElementById(id);
const form = byId('calculator');
const keys = ['a', 'b'];
const cardName = id => 'Card ' + id.toUpperCase();
const fields = [];
const modes = ['first', 'ongoing', 'over-time'];
let period = 'first';
let years = 3;

function el(tag, className = '', text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

// Return the actual control so we can label, validate and reset each field.
function amount(parent, id, label, value, {
  unit = 'dollars', prefix = '$', optional = false, hint = '', card = '', condensed = false
} = {}) {
  const row = el('div', condensed ? 'cell' : 'field');
  const title = el('label', condensed ? 'visually-hidden' : '', label);
  title.htmlFor = id;
  const wrap = el('span', 'box');
  if (prefix) wrap.append(el('span', 'prefix', prefix));
  const input = el('input');
  input.id = id;
  input.inputMode = unit === 'months' ? 'numeric' : 'decimal';
  input.defaultValue = value ?? '';
  input.placeholder = hint;
  input.required = !optional;
  if (card) input.setAttribute('aria-label', cardName(card) + ' ' + label);
  const message = el('span', 'error');
  message.id = id + '-error';
  input.setAttribute('aria-describedby', message.id);
  fields.push({ input, unit, optional, message });
  wrap.append(input);
  row.append(title, wrap, message);
  parent.append(row);
  return input;
}

for (const group of categories) {
  amount(byId('purchases'), group.id, group.label, group.monthly);
}
amount(byId('purchases'), 'other', 'Other purchases', spending.other);
amount(byId('carried'), 'balance', 'Average balance', spending.balance);
amount(byId('carried'), 'months', 'Months per year', spending.months, { prefix: '', unit: 'months' });

function setupCard(id) {
  const card = cards[id];
  const paper = byId('receipt-template').content.firstElementChild.cloneNode(true);
  paper.id = 'paper-' + id;
  paper.classList.add(id);
  paper.querySelector('.badge').textContent = id.toUpperCase();
  paper.querySelector('.net').id = 'net-' + id;
  const edit = paper.querySelector('.edit');
  edit.href = '#editor-' + id;
  edit.setAttribute('aria-label', 'Edit terms for ' + cardName(id));
  byId('receipts').append(paper);

  const editor = el('section', 'panel editor ' + id);
  editor.id = 'editor-' + id;
  editor.tabIndex = -1;
  const heading = el('h3', 'line', cardName(id));
  const kind = el('select');
  kind.id = 'kind-' + id;
  kind.setAttribute('aria-label', cardName(id) + ' rewards type');
  kind.append(new Option('Cash back', 'cash', card.kind === 'cash'),
    new Option('Points', 'points', card.kind === 'points'));
  kind.value = card.kind;
  heading.append(kind);
  editor.append(heading);
  const add = (key, label, options = {}) =>
    amount(editor, key + '-' + id, label, card[key], { card: id, ...options });
  add('fee', 'Annual fee');
  const waive = el('input');
  waive.id = 'waive-' + id;
  waive.type = 'checkbox';
  waive.defaultChecked = card.waive;
  waive.setAttribute('aria-label', cardName(id) + ' first year free of annual fee');
  const waiver = el('label', 'waiver');
  waiver.append(waive, 'Waive the first year’s fee');
  editor.append(waiver);
  add('apr', 'Purchase APR (%)', { prefix: '', unit: 'apr' });
  const point = add('pointValue', 'Cents per point (¢)', { prefix: '', unit: 'pointValue' });
  const base = add('base', 'Base rate', { prefix: '', unit: 'rate' });
  const table = el('div', 'rates');
  const column = el('span');
  table.append(el('span', '', 'Category'), column, el('span', '', 'Yearly cap ($)'));
  for (const { id: group, label } of categories) {
    table.append(el('span', '', label));
    const shared = { card: id, condensed: true, optional: true, prefix: '' };
    amount(table, 'rate-' + group + '-' + id, label + ' rate', card.rates[group],
      { ...shared, unit: 'rate', hint: 'Base' });
    amount(table, 'cap-' + group + '-' + id, label + ' spending cap', card.caps[group],
      { ...shared, hint: 'No cap' });
  }
  editor.append(table);
  const syncKind = () => {
    const isPoints = kind.value === 'points';
    point.disabled = point.closest('.field').hidden = !isPoints;
    const units = isPoints ? 'pts/$' : '%';
    const text = 'Base rate (' + units + ')';
    editor.querySelector('label[for="' + base.id + '"]').textContent = text;
    base.setAttribute('aria-label', cardName(id) + ' ' + text);
    column.textContent = 'Rate (' + units + ')';
    for (const { id: group, label } of categories) {
      table.querySelector('#rate-' + group + '-' + id).setAttribute(
        'aria-label', cardName(id) + ' ' + label + ' rate in ' + units);
    }
  };
  kind.addEventListener('input', syncKind);
  syncKind();
  editor.append(el('h4', '', 'First-year bonus'));
  add('bonus', 'Bonus value in CAD');
  add('threshold', 'Minimum spend');
  add('window', 'Qualifying months', { unit: 'months', prefix: '' });
  const preview = el('p', 'preview');
  preview.id = 'preview-' + id;
  editor.append(preview);
  byId('editors').append(editor);
  const audit = el('section', 'audit');
  audit.id = 'audit-' + id;
  byId('audit-cards').append(audit);
  return syncKind;
}

const syncKinds = keys.map(setupCard);

function readAll() {
  const values = {};
  let error;
  for (const { input, unit, optional, message } of fields) {
    message.textContent = '';
    input.removeAttribute('aria-invalid');
    if (input.disabled) continue;
    try {
      values[input.id] = parse(input.value, unit, optional);
    } catch (e) {
      error ??= input;
      message.textContent = e.message;
      input.setAttribute('aria-invalid', 'true');
    }
  }
  return { values, error };
}

function readCard(id, values) {
  const read = key => values[key + '-' + id];
  const byCategory = key => Object.fromEntries(categories.map(({ id }) => [id, read(key + '-' + id)]));
  return {
    kind: byId('kind-' + id).value, base: read('base'), pointValue: read('pointValue'),
    rates: byCategory('rate'), caps: byCategory('cap'),
    fee: read('fee'), waive: byId('waive-' + id).checked, apr: read('apr'),
    bonus: read('bonus'), threshold: read('threshold'), window: read('window')
  };
}

function renderAudit(id, card, result, values) {
  const audit = byId('audit-' + id);
  const units = card.kind === 'cash' ? '%' : ' pts/$';
  const conversion = card.kind === 'points' ? ' at ' + card.pointValue + '¢ per point' : '';
  audit.replaceChildren(el('h3', '', cardName(id) + ' · Base ' + card.base + units + conversion));
  for (const row of result.rows) {
    const line = el('div', 'line');
    line.append(el('strong', '', row.label), el('strong', '', money(row.reward)));
    let explanation = money(row.spend - row.excess) + ' at ' + (row.custom ?? card.base) + units;
    if (row.excess) explanation += ' + ' + money(row.excess) + ' at base';
    else if (row.limit !== null) explanation += ' · ' + money(row.limit * 100) + ' cap';
    audit.append(line, el('div', 'small', explanation));
  }
  const note = 'Purchase APR ' + card.apr + '% on ' + money(values.balance * 100) +
    ' for ' + values.months + ' mo. Annual fee ' + money(result.fee) +
    (card.waive ? ' waived in year one.' : '.');
  audit.append(el('p', 'small', note));
  if (result.offered) {
    audit.append(el('p', 'small', 'Welcome bonus ' + money(result.offered) + ' if spending reaches ' +
      money(result.threshold) + ' in ' + card.window + ' mo. Projected ' + money(result.qualifying) + '.'));
  }
}

function renderPaper(id, card, result) {
  const paper = byId('paper-' + id);
  const set = (name, value) => { paper.querySelector('.' + name).textContent = value; };
  const multi = period === 'over-time';
  const first = period !== 'ongoing';
  const view = multi ? cumulative(result, years) : {
    rewards: result.rewards,
    bonus: first ? result.bonus : 0,
    fee: first && card.waive ? 0 : result.fee,
    interest: result.interest,
    net: result[period],
    purchases: result.annual
  };
  const when = multi ? years + '-year total' : first ? 'Year one' : 'Ongoing';
  set('kind', card.kind === 'points' ? 'Points' : 'Cash back');
  set('period', cardName(id) + ' / ' + when + ' / CAD');
  set('rewards', money(view.rewards));
  set('bonus', money(view.bonus));
  set('fee', money(-view.fee || 0));
  set('interest', money(-view.interest || 0));
  set('net', money(view.net));
  set('yield', view.purchases ? (100 * view.net / view.purchases).toFixed(2) + '% of spending' : 'No purchases');
  paper.querySelector('.fee-label').textContent = multi && years > 1 ? 'Total fees' : 'Annual fee';
  let reason = 'Base ' + card.base + (card.kind === 'cash' ? '% cash back.' : ' pts/$ at ' + card.pointValue + '¢ per point.');
  if (first && result.offered) {
    reason = (result.bonus ? 'Bonus earned. ' : 'Bonus missed. ') + money(result.qualifying) +
      ' in ' + card.window + ' mo. Minimum ' + money(result.threshold) + '.';
  } else if (!first && (result.offered || card.waive)) {
    reason = 'First-year offers have ended.';
  }
  if (first && card.waive) reason += ' First fee waived.';
  if (result.interest) reason += ' APR ' + card.apr + '%.';
  set('reason', reason);
  byId('preview-' + id).textContent = 'First year ' + money(result.first) + ' · Ongoing ' + money(result.ongoing);
}

const horizons = Array.from({ length: maxYears }, (_, index) => {
  const year = index + 1;
  const button = el('button');
  button.type = 'button';
  button.append(el('span', '', year), el('strong'));
  button.addEventListener('click', () => {
    years = year;
    update();
  });
  byId('horizons').append(button);
  return button;
});

function renderTimeline(a, b) {
  horizons.forEach((button, i) => {
    const year = i + 1;
    const left = cumulative(a, year).net;
    const right = cumulative(b, year).net;
    const leader = left === right ? '=' : left > right ? 'A' : 'B';
    const label = 'Through year ' + year + ' · ' + comparison(left, right);
    button.lastElementChild.textContent = leader;
    button.dataset.leader = leader;
    button.title = label;
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-pressed', String(years === year));
  });
}

function update() {
  const { values, error } = readAll();
  const multi = period === 'over-time';
  byId('annual-note').hidden = byId('projection').hidden = !multi || !!error;
  byId('inspect').hidden = !!error;
  byId('fix').hidden = !error;
  byId('warning').hidden = true;
  byId('print-spending').textContent = '';
  byId('receipts').hidden = byId('audit').hidden = byId('print').disabled = !!error;
  if (error) {
    byId('monthly').textContent = byId('annual').textContent = '—';
    for (const id of keys) byId('preview-' + id).textContent = '';
    byId('gap').textContent = 'Check the highlighted amount.';
    byId('alternate').textContent = error.getAttribute('aria-label') ?? error.labels[0].textContent;
    return;
  }
  const [a, b] = keys.map(id => {
    const card = readCard(id, values);
    const result = calculate(values, card);
    renderPaper(id, card, result);
    renderAudit(id, card, result, values);
    return result;
  });
  byId('monthly').textContent = money(a.annual / 12);
  byId('annual').textContent = money(a.annual);
  const left = multi ? cumulative(a, years).net : a[period];
  const right = multi ? cumulative(b, years).net : b[period];
  byId('gap').textContent = (multi ? years + '-year total · ' : '') + comparison(left, right);
  byId('warning').hidden = Math.max(left, right) >= 0;
  byId('print-spending').textContent = 'Purchases of ' + money(a.annual / 12) +
    ' per month × 12 = ' + money(a.annual) + ' per year. Interest uses a simple monthly estimate.';
  if (multi) {
    renderTimeline(a, b);
    byId('alternate').textContent = 'Same spending and terms each year. The bonus and fee waiver count only in year one.';
    return;
  }
  const alt = period === 'first' ? 'ongoing' : 'first';
  byId('alternate').textContent = (alt === 'ongoing' ? 'In later years, ' : 'In year one, ') +
    comparison(a[alt], b[alt]).replace(/^Both/, 'both');
}

function selectPeriod(id) {
  period = id;
  for (const mode of modes) byId(mode).setAttribute('aria-pressed', String(mode === id));
  update();
}

for (const mode of modes) byId(mode).addEventListener('click', () => selectPeriod(mode));
byId('fix').addEventListener('click', () => form.querySelector('[aria-invalid]')?.focus());
byId('reset').addEventListener('click', () => {
  // The reset button shares its ID with the native form method.
  HTMLFormElement.prototype.reset.call(form);
  for (const sync of syncKinds) sync();
  byId('audit').open = false;
  years = 3;
  selectPeriod('first');
});
byId('print').addEventListener('click', () => window.print());
let wasOpen;
window.addEventListener('beforeprint', () => {
  wasOpen = byId('audit').open;
  byId('audit').open = true;
});
window.addEventListener('afterprint', () => { byId('audit').open = wasOpen; });
form.addEventListener('input', update);
form.addEventListener('submit', event => event.preventDefault());
update();
form.hidden = byId('actions').hidden = false;

import {yearByMonth} from './monthly.mjs';
{
  const panel=byId('monthly-test'),rows=byId('cap-rows'),answer=byId('cap-result');
  const cash=n=>new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD'}).format(n/100);
  const labels=['Shared category','Uncertain','Base only'];
  const grid='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').map((month,i)=>{
    const tr=document.createElement('tr'),h=document.createElement('th');
    h.scope='row';h.textContent=month;tr.append(h);
    const inputs=labels.map((label,col)=>{
      const cell=document.createElement('td'),input=document.createElement('input');
      input.setAttribute('aria-label',month+' '+label);input.inputMode='decimal';input.maxLength=10;
      input.value=col||i>=4?'0':'3000';cell.append(input);tr.append(cell);return input;
    });
    const extra=tr.insertCell();rows.append(tr);return {inputs,extra};
  });
  function renderMonthly(){
    const data=grid.map(r=>r.inputs.map(n=>n.value)),terms=Object.fromEntries(new FormData(panel));
    try{
      const yes=yearByMonth(data,terms,true),no=yearByMonth(data,terms,false);
      const picked=terms.assume==='yes'?yes:no;
      grid.forEach((r,i)=>{
        const over=picked.rows[i].overflow;
        r.extra.textContent=over?cash(over):'—';r.extra.classList.toggle('hit',over>0);
      });
      const verdict=x=>x.delta===0?'Tie':(x.delta>0?'Points':'Cash')+' ahead by '+cash(Math.abs(x.delta));
      answer.textContent=verdict(picked);
      byId('cap-detail').textContent=picked.points.toLocaleString('en-CA',{maximumFractionDigits:2})+' points · '+cash(picked.net)+' after fees vs '+cash(picked.alternative)+' cash back after fees.';
      byId('cap-spending').textContent=cash(picked.total)+' spent · '+cash(picked.boosted)+' at the bonus rate · '+cash(picked.normal)+' at base, including '+cash(picked.overflow)+' over the monthly cap.';
      byId('cap-both').textContent='If uncertain purchases qualify, '+verdict(yes).toLowerCase()+'. If they earn base only, '+verdict(no).toLowerCase()+'.';
    }catch{
      answer.textContent='Check the amounts';
      byId('cap-detail').textContent='Fill each cell, using 0 for none. Use non-negative amounts up to $1,000,000 with at most two decimals. Rates and point value can have up to four decimals and a maximum of 100.';
      byId('cap-spending').textContent=byId('cap-both').textContent='';
      grid.forEach(r=>{r.extra.textContent='';r.extra.classList.remove('hit');});
    }
  }
  for(const btn of panel.querySelectorAll('[data-months]'))btn.onclick=()=>{
    const months=Number(btn.dataset.months);
    panel.reset();
    grid.forEach((row,i)=>row.inputs.forEach((n,j)=>{n.value=String(j||i>=months?0:12000/months);}));
    if(months===6)grid[3].inputs[1].value='1100';
    renderMonthly();
  };
  panel.onsubmit=e=>e.preventDefault();panel.addEventListener('input',renderMonthly);renderMonthly();
}
