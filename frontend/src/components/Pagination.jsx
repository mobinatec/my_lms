import React from 'react';
export default function Pagination({ page, pageSize, totalItems, onPageChange, onPageSizeChange }) {
  const pageCount = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= 9 && pageSize === 9) return null;
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);
  return <nav className="public-pagination" aria-label="صفحه‌بندی فهرست">
    <div className="public-pagination-info">نمایش {start} تا {end} از {totalItems} مورد</div>
    <label className="public-pagination-size">تعداد نمایش در صفحه
      <select value={pageSize} onChange={event => onPageSizeChange(Number(event.target.value))}>
        {[9,18,27,36,45].map(size => <option key={size} value={size}>{size} مورد</option>)}
      </select>
    </label>
    <div className="public-pagination-pages">
      <button type="button" disabled={page <= 1} onClick={() => onPageChange(page-1)}>قبلی</button>
      {Array.from({length:pageCount},(_,i)=>i+1).map(number=><button type="button" key={number} className={page===number?'active':''} aria-current={page===number?'page':undefined} onClick={()=>onPageChange(number)}>{number}</button>)}
      <button type="button" disabled={page>=pageCount} onClick={() => onPageChange(page+1)}>بعدی</button>
    </div>
  </nav>;
}
