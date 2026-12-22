import { money, parse } from './model.mjs';
import { seasonal } from './config.mjs';
import { yearByMonth } from './monthly.mjs';

const byId = id => document.getElementById(id);
const form = byId('monthly-test');
const terms = key => form.elements.namedItem(key);
const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const pointCount = n => n.toLocaleString('en-CA', { maximumFractionDigits: 6 });
const labels = ['Groceries', 'Dining', 'Unsure', 'Base', 'Excluded'];
const units = { boost: 'rate', floor: 'rate', flat: 'rate', worth: 'pointValue' };
const numeric = new Map();
const solo = document.body.classList.contains('seasonal');
let selected = 0;
let previous;
let current;

function el(tag, cls, text = '') {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
}

function register(input, unit = 'dollars') {
  input.required = true;
  input.inputMode = 'decimal';
  input.setAttribute('aria-describedby', 'cap-error');
  numeric.set(input, unit);
}

for (const name of Object.keys(seasonal.terms)) register(terms(name), units[name]);

const grid = months.map((month, i) => {
  const row = el('fieldset', 'month-row');
  const legend = el('legend', 'visually-hidden', month + ' spending');
  const label = el('span', 'month-name', month);
  label.setAttribute('aria-hidden', 'true');
  row.append(legend, label);
  const inputs = labels.map(title => {
    const field = el('label', 'month-cell', title);
    const input = el('input', '');
    input.setAttribute('aria-label', month + ' ' + title);
    register(input);
    field.append(input);
    row.append(field);
    return input;
  });
  const extra = el('span', 'over');
  row.append(extra);
  byId('cap-rows').append(row);

  const mark = el('button', 'month-mark');
  mark.type = 'button';
  const bar = el('span', 'bar');
  const bonus = el('span', 'bonus-bar'), overflow = el('span', 'over-bar');
  bar.append(overflow, bonus);
  mark.append(bar, el('span', 'tick', month));
  mark.addEventListener('click', () => focusMonth(i));
  byId('plot').append(mark);
  for (const input of inputs) input.addEventListener('focus', () => focusMonth(i));
  return { inputs, row, extra, mark, bonus, overflow };
});

function focusMonth(index) {
  selected = index;
  grid.forEach(({ mark, row }, i) => {
    mark.setAttribute('aria-pressed', String(i === selected));
    row.classList.toggle('chosen', i === selected);
  });
  const item = current?.rows[index];
  if (!item) return;
  const rest = current.ceiling - item.boosted;
  const note = item.overflow ? money(item.overflow) + ' over the cap earns base points.' :
    rest ? money(rest) + ' left before reset.' : 'Limit reached exactly.';
  byId('month-summary').textContent = months[index] + ' · ' + money(item.boosted) + ' at the bonus rate. ' + note;
}

function verdict(result) {
  if (result.delta === 0) return 'Tie';
  const ahead = Math.max(result.net, result.alternative) < 0 ? ' costs less by ' : ' ahead by ';
  return (result.delta > 0 ? 'Points' : 'Cash') + ahead + money(Math.abs(result.delta));
}

function plot(result) {
  const maximum = Math.max(1, result.ceiling, ...result.rows.map(r => r.qualified));
  byId('plot').style.setProperty('--threshold', result.ceiling / maximum);
  byId('limit').textContent = money(result.ceiling) + ' / month';
  byId('plot').hidden = false;
  grid.forEach(({ mark, bonus, overflow, extra }, i) => {
    const item = result.rows[i];
    mark.title = months[i] + ' · ' + money(item.boosted) + ' at bonus rate · ' + money(item.overflow) + ' over cap';
    mark.setAttribute('aria-label', mark.title);
    bonus.style.height = 100 * item.boosted / maximum + '%';
    overflow.style.height = 100 * item.overflow / maximum + '%';
    extra.textContent = item.overflow ? money(item.overflow) : '—';
    extra.classList.toggle('hit', item.overflow > 0);
  });
  focusMonth(selected);
}

function check() {
  let first;
  let message;
  for (const [input, unit] of numeric) {
    input.removeAttribute('aria-invalid');
    try {
      parse(input.value, unit);
    } catch (error) {
      input.setAttribute('aria-invalid', 'true');
      if (!first) {
        first = input;
        message = error.message;
      }
    }
  }
  const problem = byId('cap-error');
  problem.hidden = !first;
  byId('cap-print').disabled = !!first;
  if (!first) return true;
  const jump = el('button', '', 'Go to ' + (first.getAttribute('aria-label') || first.labels[0].textContent));
  jump.type = 'button';
  jump.addEventListener('click', () => first.focus());
  problem.replaceChildren(message + ' Use 0 for none. ', jump);
  current = null;
  byId('cap-result').textContent = 'Check the highlighted entries';
  byId('plot').hidden = true;
  for (const id of ['cap-detail', 'cap-spending', 'even', 'cap-both', 'limit', 'year-total', 'point-net', 'cash-net', 'month-summary', 'print-assumptions']) {
    byId(id).textContent = '';
  }
  for (const { extra } of grid) {
    extra.textContent = '';
    extra.classList.remove('hit');
  }
  return false;
}

const values = () => grid.map(({ inputs }) => inputs.map(input => input.value));
function render() {
  if (!check()) return;
  const data = values().map(([food, dining, uncertain, base, excluded]) => [food, uncertain, base, dining, excluded]);
  const t = Object.fromEntries(new FormData(form));
  const yes = yearByMonth(data, t, true), no = yearByMonth(data, t, false);
  const r = current = t.assume === 'yes' ? yes : no;
  plot(r);
  const effective = val => r.total ? ' · ' + (val * 100 / r.total).toFixed(2) + '%' : '';
  byId('cap-result').textContent = verdict(r);
  byId('cap-detail').textContent = pointCount(r.points) + ' points at ' + Number(t.worth) + '¢ each · ' + money(r.total) + ' spent';
  byId('point-net').textContent = money(r.net) + effective(r.net);
  byId('cash-net').textContent = money(r.alternative) + effective(r.alternative);
  byId('year-total').textContent = 'All purchases · ' + money(r.total);
  byId('cap-spending').textContent = money(r.boosted) + ' at bonus rate · ' + money(r.normal) +
    ' at base, including ' + money(r.overflow) + ' over cap.' + (r.skipped ? ' Excluded ' + money(r.skipped) + '.' : '');
  const change = r.level.net - r.net;
  byId('even').textContent = !change ? 'Spreading these purchases evenly would leave the net result unchanged.' :
    (r.level.delta === 0 ? 'Even spending would mean a tie.' : 'Even spending puts ' + verdict(r.level).toLowerCase() + '.') + ' That’s ' + money(Math.abs(change)) +
    (change > 0 ? ' more' : ' less') + ' in points value.';
  byId('cap-both').textContent = r.uncertain ?
    'If the ' + money(r.uncertain) + ' qualifies, ' + verdict(yes).toLowerCase() +
    '. If those purchases earn base only, ' + verdict(no).toLowerCase() + '.' :
    'No uncertain spending. Use “Unsure” when a store might earn base only. Both outcomes will appear here.';
  byId('print-assumptions').textContent =
    'Monthly limit ' + money(r.ceiling) + ' · ' + t.boost + ' bonus and ' + t.floor + ' base points per dollar. ' +
    (t.assume === 'yes' ? 'Unsure counts toward the cap.' : 'Unsure earns base only.') +
    ' Points value ' + money(r.gross) + ' less ' + money(r.fees) + ' in fees, including ' + money(Math.round(Number(t.extra) * 100)) +
    ' for extra cards. Cash back at ' + t.flat + '% earns ' + money(r.cashGross) + ' less ' + money(r.cashFees) +
    ' in fees, including ' + money(Math.round(Number(t.otherExtra) * 100)) + ' for extra cards. Percentages use all purchases. ' +
    'No interest or welcome offers. Confirm the terms with your issuer. CoolCode.ca/cardreceipt/monthly-cap/';
}

function setPattern(id) {
  for (const button of byId('cap-picks').querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.months === String(id)));
  }
}

function replace(entries, active) {
  const saved = { entries: values(), active: byId('cap-picks').querySelector('[aria-pressed=true]')?.dataset.months };
  grid.forEach(({ inputs }, i) => inputs.forEach((input, j) => { input.value = entries[i][j]; }));
  previous = saved;
  byId('undo').hidden = false;
  setPattern(active);
  render();
}

for (const example of seasonal.examples) {
  const button = el('button', '', example.label);
  button.type = 'button';
  button.dataset.months = example.id;
  button.addEventListener('click', () => {
    selected = 0;
    replace(months.map((_, i) => i < example.active ? example.row : labels.map(() => 0)), example.id);
  });
  byId('cap-picks').append(button);
}
byId('copy-jan').addEventListener('click', () => {
  const cells = values()[0];
  replace(months.map(() => cells));
});
form.querySelector('[data-months="0"]').addEventListener('click', () => replace(months.map(() => labels.map(() => 0))));
byId('undo').addEventListener('click', () => {
  replace(previous.entries, previous.active);
  byId('undo').hidden = true;
});
function resetTerms() {
  for (const [key, value] of Object.entries(seasonal.terms)) terms(key).value = value;
  terms('assume').value = 'yes';
}
byId('cap-reset').addEventListener('click', () => { resetTerms(); render(); });
byId('month-edit').addEventListener('click', event => {
  event.preventDefault();
  grid[selected].inputs[0].focus();
});
form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('input', event => {
  if (byId('cap-rows').contains(event.target)) {
    setPattern(null);
    byId('undo').hidden = true;
  }
  render();
});
byId('cap-print').addEventListener('click', () => {
  document.body.classList.add('print-months');
  window.print();
});
window.addEventListener('afterprint', () => {
  if (!solo) document.body.classList.remove('print-months');
});
resetTerms();
byId('cap-picks').querySelector('button').click();
byId('undo').hidden = true;
form.hidden = false;
