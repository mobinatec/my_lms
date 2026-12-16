import React from 'react';

export default function Pagination({ page, pageSize, totalItems, onPageChange, onPageSizeChange }) {
  const pageCount = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= 9 && pageSize === 9) return null;

  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);
  const visiblePages = new Set([1, pageCount]);
  for (let number = Math.max(1, page - 2); number <= Math.min(pageCount, page + 2); number += 1) {
    visiblePages.add(number);
  }
  const pages = [...visiblePages].sort((a, b) => a - b);
  const pageItems = pages.flatMap((number, index) => {
    const previous = pages[index - 1];
    return [
      ...(previous && number - previous > 1 ? [{ type: 'ellipsis', key: `ellipsis-${previous}` }] : []),
      { type: 'page', number, key: number },
    ];
  });

  return (
    <nav className="public-pagination" aria-label="صفحه‌بندی فهرست">
      <div className="public-pagination-top">
        <div className="public-pagination-summary">
          <span className="public-pagination-summary-label">نمایش نتایج</span>
          <strong>{start.toLocaleString('fa-IR')}–{end.toLocaleString('fa-IR')}</strong>
          <span>از {totalItems.toLocaleString('fa-IR')} مورد</span>
        </div>
        <label className="public-pagination-size">
          <span>تعداد در هر صفحه</span>
          <select value={pageSize} onChange={event => onPageSizeChange(Number(event.target.value))}>
            {[9, 18, 27, 36, 45].map(size => (
              <option key={size} value={size}>{size.toLocaleString('fa-IR')} مورد</option>
            ))}
          </select>
        </label>
      </div>

      <div className="public-pagination-bottom">
        <span className="public-pagination-current">صفحه <b>{page.toLocaleString('fa-IR')}</b> از {pageCount.toLocaleString('fa-IR')}</span>
        <div className="public-pagination-pages">
          <button className="public-pagination-arrow" type="button" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)} aria-label="صفحه بعدی">
            <span>بعدی</span><span aria-hidden="true">←</span>
          </button>
          {pageItems.map(item => item.type === 'ellipsis' ? (
            <span className="public-pagination-ellipsis" key={item.key} aria-hidden="true">…</span>
          ) : (
            <button type="button" key={item.key} className={page === item.number ? 'active' : ''} aria-current={page === item.number ? 'page' : undefined} onClick={() => onPageChange(item.number)}>
              {item.number.toLocaleString('fa-IR')}
            </button>
          ))}
          <button className="public-pagination-arrow" type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="صفحه قبلی">
            <span aria-hidden="true">→</span><span>قبلی</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
