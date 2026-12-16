import React from 'react';
import './Pagination.css';

export default function Pagination({ page, pageSize, totalItems, onPageChange, onPageSizeChange, forceVisible = false }) {
  const pageCount = Math.max(1, Math.ceil(totalItems / pageSize));
  if (!forceVisible && totalItems <= 9 && pageSize === 9) return null;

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
    <nav className="pagination-editorial" aria-label="صفحه‌بندی فهرست">
      <div className="pagination-editorial-summary" aria-live="polite">
        <span className="pagination-editorial-caption">نمایش</span>
        <strong>{fa(start)}–{fa(end)}</strong>
        <span className="pagination-editorial-caption">از</span>
        <strong>{fa(totalItems)}</strong>
        <span className="pagination-editorial-caption">مورد</span>
      </div>

      <div className="pagination-editorial-pages" dir="rtl">
        <button
          className="pagination-editorial-arrow"
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="صفحه قبلی"
        >
          <span aria-hidden="true">›</span>
          <span className="pagination-editorial-arrow-label">قبلی</span>
        </button>

        <div className="pagination-editorial-numbers" aria-label="انتخاب شماره صفحه">
          {items.map(item => item.type === 'gap'
            ? <span className="pagination-editorial-ellipsis" key={item.key} aria-hidden="true">…</span>
            : (
              <button
                type="button"
                key={item.key}
                className={page === item.value ? 'is-active' : ''}
                aria-current={page === item.value ? 'page' : undefined}
                aria-label={`صفحه ${fa(item.value)}`}
                onClick={() => onPageChange(item.value)}
              >
                {fa(item.value)}
              </button>
            ))}
        </div>

        <button
          className="pagination-editorial-arrow"
          type="button"
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
          aria-label="صفحه بعدی"
        >
          <span className="pagination-editorial-arrow-label">بعدی</span>
          <span aria-hidden="true">‹</span>
        </button>
      </div>

      <label className="pagination-editorial-size">
        <span>تعداد در صفحه</span>
        <select
          value={pageSize}
          onChange={event => onPageSizeChange(Number(event.target.value))}
          aria-label="تعداد موارد در هر صفحه"
        >
          {[9, 18, 27, 36, 45].map(size => (
            <option key={size} value={size}>{fa(size)} مورد</option>
          ))}
        </select>
      </label>
    </nav>
  );
}
