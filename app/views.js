// HTML for the list and detail pages, built from the deal data.
// Every value is escaped before it goes into the page.

import { percentOff, saveAmount } from './filters.js';

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
const day = (iso) =>
  new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  }) + ' UTC';

const VERDICT_LABEL = {
  'new-low': 'New low',
  strong: 'Strong price',
  routine: 'Routine sale',
};

export function verdictBadge(deal) {
  return `<span class="verdict verdict-${escape(deal.verdict)}">${escape(VERDICT_LABEL[deal.verdict] ?? deal.verdict)}</span>`;
}

export function dealCard(d) {
  return `<article class="card">
  <div class="card-top">
    <h2><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h2>
    ${verdictBadge(d)}
  </div>
  <p class="meta">${escape(d.store)} &middot; ${escape(d.category)}</p>
  <p class="price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s>
    <span class="off">${percentOff(d)}% off &middot; save ${usd(saveAmount(d))}</span></p>
  <p class="why">${escape(d.why)}</p>
  ${d.best ? '<p class="best">Best price for this product on the board</p>' : ''}
  <p class="source">Price read in: ${escape(d.source)}</p>
  <p class="actions"><a class="store-link" href="${escape(d.url)}" rel="noopener">Shop at ${escape(d.store)} &rarr;</a>
  <span class="checked">Checked ${day(d.checked)}</span></p>
</article>`;
}

export function dealRows(deals) {
  if (deals.length === 0) {
    return '<p class="empty">No deal matches. Try clearing a filter or searching for something else.</p>';
  }
  return deals.map(dealCard).join('\n');
}

export function listPage(deals, state, total) {
  const count =
    deals.length === total
      ? `${total} deals`
      : `${deals.length} of ${total} deals`;
  const active = [];
  if (state.query) active.push(`matching “${state.query}”`);
  if (state.category) active.push(`in ${state.category}`);
  if (state.store) active.push(`at ${state.store}`);
  if (Number(state.minOff) > 0) active.push(`${state.minOff}% off or more`);
  const activeLine =
    active.length > 0 ? `<p class="active-filters">Showing ${escape(active.join(' · '))} — <button type="button" class="linklike" data-clear>clear all</button></p>` : '';
  return `<h1>Black Friday 2026 deals, checked</h1>
<p class="lede">Every price below was read at a named store on Nov 27, 2026, with the
usual price beside it — and an honest verdict on whether it is really a deal.
Prices can change; the store page is the final word.</p>
<p class="count" id="count">${escape(count)} &middot; sorted by ${escape(sortLabel(state.sort))}</p>
${activeLine}
<div class="grid">${dealRows(deals)}</div>`;
}

function sortLabel(sort) {
  return { discount: 'biggest discount', price: 'lowest price', verdict: 'best verdict', saving: 'biggest saving' }[sort] ?? 'biggest discount';
}

export function detailPage(d) {
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <div class="card-top"><h1>${escape(d.title)}</h1>${verdictBadge(d)}</div>
  <p class="meta">${escape(d.store)} &middot; ${escape(d.category)}</p>
  <p class="price big"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s>
    <span class="off">${percentOff(d)}% off &middot; save ${usd(saveAmount(d))}</span></p>
  <p class="why">${escape(d.why)}</p>
  ${d.best ? '<p class="best">Best price for this product on the board</p>' : ''}
  <dl>
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Sale price</dt><dd>${usd(d.price)}</dd>
    <dt>Usual price</dt><dd>${usd(d.was)}</dd>
    <dt>Discount</dt><dd>${percentOff(d)}% off (save ${usd(saveAmount(d))})</dd>
    <dt>Price checked</dt><dd>${day(d.checked)}</dd>
    <dt>Price read in</dt><dd>${escape(d.source)}</dd>
  </dl>
  <p><a class="store-link big-link" href="${escape(d.url)}" rel="noopener">Shop at ${escape(d.store)} &rarr;</a></p>
</article>`;
}

export function missingPage() {
  return `<h1>Deal not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
