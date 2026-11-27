// Pure deal filtering and sorting: no DOM here, so the rules are easy to test.
// A deal's discount is arithmetic: (was - price) / was.

export function percentOff(deal) {
  return Math.round((1 - deal.price / deal.was) * 100);
}

export function saveAmount(deal) {
  return Math.round((deal.was - deal.price) * 100) / 100;
}

const VERDICT_RANK = { 'new-low': 0, strong: 1, routine: 2 };

export function verdictRank(deal) {
  return VERDICT_RANK[deal.verdict] ?? 3;
}

// state: { query, category, store, minOff, sort }
// sort: 'discount' (biggest % off first), 'price' (lowest sale price first),
// 'verdict' (best verdict, then biggest discount), 'saving' (most dollars off).
export function filterDeals(deals, state) {
  const q = (state.query ?? '').trim().toLowerCase();
  // Clamp the discount floor to a sane range: a bad value never empties the board.
  const minOff = Math.min(100, Math.max(0, Number(state.minOff ?? 0) || 0));
  return deals.filter((d) => {
    if (state.category && d.category !== state.category) return false;
    if (state.store && d.store !== state.store) return false;
    if (percentOff(d) < minOff) return false;
    if (q !== '') {
      const hay = `${d.title} ${d.store} ${d.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function sortDeals(deals, sort) {
  const list = [...deals];
  switch (sort) {
    case 'price':
      list.sort((a, b) => a.price - b.price || percentOff(b) - percentOff(a));
      break;
    case 'verdict':
      list.sort(
        (a, b) =>
          verdictRank(a) - verdictRank(b) ||
          percentOff(b) - percentOff(a) ||
          a.price - b.price,
      );
      break;
    case 'saving':
      list.sort((a, b) => saveAmount(b) - saveAmount(a));
      break;
    case 'discount':
    default:
      list.sort((a, b) => percentOff(b) - percentOff(a) || a.price - b.price);
      break;
  }
  return list;
}

export function applyState(deals, state) {
  return sortDeals(filterDeals(deals, state), state.sort ?? 'discount');
}
