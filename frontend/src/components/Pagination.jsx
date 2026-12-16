import React from 'react';

export default function Pagination({ page, pageSize, totalItems, onPageChange, onPageSizeChange }) {
  const pageCount = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= 9 && pageSize === 9) return null;

  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);
  const visible = new Set([1, pageCount]);
  for (let value = Math.max(1, page - 1); value <= Math.min(pageCount, page + 1); value += 1) visible.add(value);
  const pages = [...visible].sort((a, b) => a - b);
  const items = pages.flatMap((value, index) => {
    const previous = pages[index - 1];
    return [...(previous && value - previous > 1 ? [{ type: 'gap', key: `gap-${previous}` }] : []), { type: 'page', value, key: value }];
  });
  const fa = value => value.toLocaleString('fa-IR');

  return (
    <nav className="pagination-pro" aria-label="صفحه‌بندی فهرست">
      <div className="pagination-pro-meta">
        <span className="pagination-pro-count"><i aria-hidden="true">▦</i><span>نمایش <b>{fa(start)} تا {fa(end)}</b> از {fa(totalItems)} مورد</span></span>
        <label className="pagination-pro-size">
          <span>تعداد نمایش</span>
          <select value={pageSize} onChange={event => onPageSizeChange(Number(event.target.value))} aria-label="تعداد موارد در هر صفحه">
            {[9, 18, 27, 36, 45].map(size => <option key={size} value={size}>{fa(size)} مورد</option>)}
          </select>
        </label>
      </div>

      <div className="pagination-pro-navigation">
        <span className="pagination-pro-status">صفحه <b>{fa(page)}</b><span>/</span>{fa(pageCount)}</span>
        <div className="pagination-pro-controls" dir="rtl">
          <button className="pagination-pro-step" type="button" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)} aria-label="صفحه بعدی">
            <span aria-hidden="true">‹</span><small>بعدی</small>
          </button>
          <div className="pagination-pro-numbers">
            {items.map(item => item.type === 'gap'
              ? <span className="pagination-pro-gap" key={item.key} aria-hidden="true">···</span>
              : <button type="button" key={item.key} className={page === item.value ? 'is-current' : ''} aria-current={page === item.value ? 'page' : undefined} onClick={() => onPageChange(item.value)}>{fa(item.value)}</button>)}
          </div>
          <button className="pagination-pro-step" type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="صفحه قبلی">
            <small>قبلی</small><span aria-hidden="true">›</span>
          </button>
        </div>
      </div>
    </nav>
  );
}

// Keep pagination controls accessible and responsive across viewport sizes.
