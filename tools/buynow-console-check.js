// Buy Now console check – paste into the browser console (F12) on a brand store product page.
// Read-only: it does not redirect or add anything to a cart.
(() => {
  const out = {};
  const pd = window.product_data;
  out['1. product_data found'] = !!pd;
  if (!pd) { console.table(out); return; }
  out['   product'] = pd.name;

  const btn = document.querySelector('[data-pd6-buynow]');
  out['2. Buy Now button found'] = !!btn;
  if (btn) {
    out['   button text'] = btn.textContent.trim();
    out['   button disabled'] = btn.disabled;
  }

  const norm = s => String(s || '').toLowerCase().replace(/[:\s]+/g, '_').replace(/_+$/, '');
  const val = cf => String(cf.value_formatted || cf.value || '').trim();
  const isLink = cf => /product_url/.test(norm(cf.label)) || /product_url/.test(norm(cf.api_name));

  const rows = [];
  (pd.custom_fields || []).forEach(cf => rows.push({ level: 'product', label: cf.label, type: cf.data_type, show_in_store: cf.show_in_store, value: val(cf) }));
  (pd.variants || []).forEach(v => (v.custom_fields || []).forEach(cf => rows.push({ level: 'variant ' + v.id + ' / ' + (v.sku || ''), label: cf.label, type: cf.data_type, show_in_store: cf.show_in_store, value: val(cf) })));

  const linkRows = rows.filter(r => /product_url/.test(norm(r.label)));
  out['3. product_url field on page'] = linkRows.length ? 'YES (' + linkRows.length + ')' : 'NO - field missing or "Show in store" is off';
  out['   product_url values'] = linkRows.map(r => r.level + ' -> ' + (r.value || '(empty)')).join(' | ') || '-';

  const curVid = (document.querySelector('[data-zs-product-variant-id]') || {}).getAttribute?.('data-zs-product-variant-id') || (pd.initial_variant || {}).id;
  const curV = (pd.variants || []).find(v => String(v.id) === String(curVid)) || (pd.variants || [])[0] || {};
  const pick = list => { const f = (list || []).find(cf => isLink(cf) && val(cf)); return f ? val(f) : ''; };
  const base = pick(curV.custom_fields) || pick(pd.custom_fields) || (pd.variants || []).map(v => pick(v.custom_fields)).find(Boolean) || '';
  const qty = parseInt((document.querySelector('[data-product-detail-counter] input') || {}).value, 10) || 1;
  out['4. selected variant'] = curVid;
  out['   quantity'] = qty;
  out['5. Buy Now would open'] = base ? base.split('#')[0] + '#ap_buynow=1&qty=' + qty : 'NOTHING - no product_url value';

  const ticked = [...document.querySelectorAll('[data-ecoca-cb]:checked')].map(cb => {
    const c = cb.closest('.ecoca-card');
    return (c && (c.getAttribute('data-buy-url') || '(no link yet)')) || '?';
  });
  out['6. ticked add-ons'] = ticked.length ? ticked.join(' | ') : 'none';

  console.table(out);
  console.log('All custom fields on this page:');
  console.table(rows);
})();
