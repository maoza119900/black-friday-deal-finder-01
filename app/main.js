// Wiring: hash routing (#/ and #/deal/<id>), control state, re-rendering.
// The deals live in data.js; the rules in filters.js; the HTML in views.js.
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { deals, stores, categories } from './data.js';
import { applyState } from './filters.js';
import { detailPage, listPage, missingPage } from './views.js';

const app = document.getElementById('app');
const searchInput = document.getElementById('search');
const categorySelect = document.getElementById('category');
const storeSelect = document.getElementById('store');
const minOffSelect = document.getElementById('min-off');
const sortSelect = document.getElementById('sort');

const state = { query: '', category: '', store: '', minOff: 0, sort: 'discount' };

function fillSelect(select, items, label) {
  for (const item of items) {
    const option = document.createElement('option');
    option.value = item;
    option.textContent = item;
    select.appendChild(option);
  }
  select.firstElementChild.textContent = label;
}

fillSelect(categorySelect, categories, 'All categories');
fillSelect(storeSelect, stores, 'All stores');

// A link can preset the board: ?q=dyson, ?category=TVs, ?store=Amazon,
// ?min-off=50, ?sort=price — so a search or a filter is shareable. This must
// run after fillSelect: setting a select's value before its options exist
// silently does nothing.
const params = new URLSearchParams(location.search);
if (params.has('q')) {
  searchInput.value = params.get('q');
  state.query = searchInput.value;
}
if (params.has('category')) categorySelect.value = params.get('category');
if (params.has('store')) storeSelect.value = params.get('store');
if (params.has('min-off')) minOffSelect.value = params.get('min-off');
if (params.has('sort')) sortSelect.value = params.get('sort');

function readState() {
  state.query = searchInput.value;
  state.category = categorySelect.value;
  state.store = storeSelect.value;
  state.minOff = Number(minOffSelect.value);
  state.sort = sortSelect.value;
}

function render() {
  window.__shotReady = false;
  readState();
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : 'Deal not found'} | Friday Finds`;
    app.innerHTML = found ? detailPage(found) : missingPage();
  } else {
    const shown = applyState(deals, state);
    document.title = 'Friday Finds — Black Friday 2026 deals, checked';
    app.innerHTML = listPage(shown, state, deals.length);
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

for (const control of [searchInput, categorySelect, storeSelect, minOffSelect, sortSelect]) {
  control.addEventListener('input', () => {
    if (location.hash.startsWith('#/deal/')) location.hash = '#/';
    else render();
  });
}

// Escape in the search box clears it and shows the full board again.
searchInput.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && searchInput.value !== '') {
    searchInput.value = '';
    if (location.hash.startsWith('#/deal/')) location.hash = '#/';
    else render();
  }
});

window.addEventListener('hashchange', render);

// The "clear all" button lives inside the rendered list: reset every control
// and show the full board again.
app.addEventListener('click', (event) => {
  if (!event.target.closest('[data-clear]')) return;
  searchInput.value = '';
  categorySelect.value = '';
  storeSelect.value = '';
  minOffSelect.value = '0';
  sortSelect.value = 'discount';
  render();
});

render();
