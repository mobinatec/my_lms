import React, { useMemo, useState } from 'react';
import { uploadAdminFile } from '../api/client.js';

const typeLabels = { portfolio: 'نمونه‌کار', team: 'عضو تیم', blog: 'مقاله', courses: 'دوره', services: 'خدمت' };
const imagePattern = /\.(?:avif|webp|jpe?g|png|gif|svg)(?:[?#].*)?$/i;

function collectStrings(value, path = [], output = []) {
  if (typeof value === 'string') {
    if (imagePattern.test(value) && !value.startsWith('data:')) output.push({ url: value, path });
    return output;
  }
  if (Array.isArray(value)) {
    value.forEach((entry, index) => collectStrings(entry, [...path, index], output));
    return output;
  }
  if (value && typeof value === 'object') {
    Object.entries(value).forEach(([key, entry]) => collectStrings(entry, [...path, key], output));
  }
  return output;
}

function getAtPath(value, path) {
  return path.reduce((current, key) => current == null ? undefined : current[key], value);
}

export default function MediaLibraryPanel({ data = {}, onEdit, onReplace }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [busyUrl, setBusyUrl] = useState('');
  const [notice, setNotice] = useState(null);

  const assets = useMemo(() => {
    const grouped = new Map();
    ['portfolio', 'team', 'blog', 'courses', 'services'].forEach(type => {
      (Array.isArray(data[type]) ? data[type] : []).forEach(item => {
        collectStrings(item).forEach(({ url, path }) => {
          const key = url;
          const entry = grouped.get(key) || { url, usedBy: [] };
          entry.usedBy.push({ type, id: item.id, title: item.title || item.name || item.id, item, path });
          grouped.set(key, entry);
        });
      });
    });
    return [...grouped.values()].sort((a, b) => String(a.usedBy[0]?.title || '').localeCompare(String(b.usedBy[0]?.title || ''), 'fa'));
  }, [data]);

  const visible = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('fa').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک');
    return assets.filter(asset => {
      if (filter !== 'all' && !asset.usedBy.some(ref => ref.type === filter)) return false;
      if (!term) return true;
      return [asset.url, ...asset.usedBy.flatMap(ref => [ref.title, typeLabels[ref.type]])]
        .some(value => String(value || '').toLocaleLowerCase('fa').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').includes(term));
    });
  }, [assets, filter, query]);

  const optimize = async asset => {
    setBusyUrl(asset.url);
    setNotice(null);
    let bitmap;
    try {
      if (/\.(?:gif|svg)(?:[?#].*)?$/i.test(asset.url)) throw new Error('تصاویر GIF و SVG برای حفظ حرکت یا ماهیت برداری، در این ابزار بازفشرده‌سازی نمی‌شوند.');
      const response = await fetch(asset.url, { credentials: 'same-origin' });
      if (!response.ok) throw new Error('دریافت فایل تصویر ناموفق بود.');
      const original = await response.blob();
      if (!original.type.startsWith('image/')) throw new Error('فایل انتخاب‌شده تصویر قابل پردازش نیست.');
      bitmap = await createImageBitmap(original);
      if (bitmap.width * bitmap.height > 40000000) throw new Error('ابعاد این تصویر برای پردازش امن در مرورگر بیش از حد بزرگ است.');
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext('2d', { alpha: true });
      if (!context) throw new Error('موتور پردازش تصویر در این مرورگر در دسترس نیست.');
      context.drawImage(bitmap, 0, 0);
      const optimized = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.9));
      if (!optimized) throw new Error('ساخت نسخه بهینه‌شده ناموفق بود.');
      if (optimized.size >= original.size * 0.98) {
        setNotice({ type: 'info', text: 'این تصویر با کیفیت انتخاب‌شده کاهش حجم مؤثری ندارد؛ فایل اصلی بدون تغییر باقی ماند.' });
        return;
      }
      const baseName = decodeURIComponent(asset.url.split('/').pop().split('?')[0]).replace(/\.[^.]+$/, '') || 'image';
      const file = new File([optimized], baseName + '-optimized.webp', { type: 'image/webp', lastModified: Date.now() });
      const uploaded = await uploadAdminFile(file);
      const nextUrl = uploaded?.data?.url || uploaded?.url;
      if (!nextUrl) throw new Error('ذخیره نسخه بهینه‌شده توسط سرور تأیید نشد.');
      await onReplace(asset.url, nextUrl);
      const savedPercent = Math.round((1 - optimized.size / original.size) * 100);
      setNotice({ type: 'ok', text: `نسخه بهینه‌شده با حفظ ابعاد تصویر ذخیره و در ${asset.usedBy.length} محل جایگزین شد؛ کاهش حجم ${savedPercent}٪. فایل اصلی حذف نشده است.` });
    } catch (error) {
      setNotice({ type: 'err', text: error?.response?.data?.message || error?.message || 'بهینه‌سازی تصویر ناموفق بود.' });
    } finally {
      bitmap?.close?.();
      setBusyUrl('');
    }
  };

  return <div className="admin-panel image-library-panel" dir="rtl">
    <div className="panel-title">
      <div><h2>کتابخانه تصاویر</h2><p className="muted">تصاویر استفاده‌شده در محتوای سایت را جست‌وجو، مشاهده و بدون حذف نسخه اصلی بهینه کنید.</p></div>
      <span className="badge">{assets.length.toLocaleString('fa-IR')} تصویر یکتا</span>
    </div>
    <div className="image-library-toolbar">
      <input className="admin-input" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="جست‌وجوی نام پروژه، بخش یا مسیر تصویر..." aria-label="جست‌وجو در کتابخانه تصاویر"/>
      <select className="admin-input" value={filter} onChange={event => setFilter(event.target.value)} aria-label="فیلتر نوع محتوا">
        <option value="all">همه بخش‌ها</option><option value="portfolio">نمونه‌کارها</option><option value="team">تیم</option><option value="blog">وبلاگ</option><option value="courses">دوره‌ها</option><option value="services">خدمات</option>
      </select>
    </div>
    {notice && <div className={`form-msg show ${notice.type === 'ok' ? 'ok' : notice.type === 'err' ? 'err' : 'info'}`} role="status">{notice.text}</div>}
    {!visible.length ? <div className="empty-state">تصویری با این جست‌وجو پیدا نشد.</div> : <div className="image-library-grid">
      {visible.map(asset => {
        const first = asset.usedBy[0];
        return <article className="image-library-card" key={asset.url}>
          <div className="image-library-preview"><img src={asset.url} alt={first?.title || 'تصویر کتابخانه رسانه'} loading="lazy" decoding="async"/></div>
          <div className="image-library-info">
            <b title={asset.url}>{first?.title || 'تصویر سایت'}</b>
            <small>{asset.usedBy.map(ref => typeLabels[ref.type]).filter((v, i, a) => a.indexOf(v) === i).join(' · ')}</small>
            <span>{asset.usedBy.length.toLocaleString('fa-IR')} محل استفاده</span>
            <code title={asset.url}>{asset.url}</code>
          </div>
          <div className="image-library-actions">
            <button type="button" className="btn btn-primary" onClick={() => optimize(asset)} disabled={!!busyUrl}>{busyUrl === asset.url ? 'در حال بهینه‌سازی…' : 'بهینه‌سازی امن'}</button>
            {first && <button type="button" className="btn btn-outline" onClick={() => onEdit?.(first.type, first.item)}>ویرایش محتوای مرتبط</button>}
          </div>
        </article>;
      })}
    </div>}
    <p className="muted image-library-footnote">بهینه‌سازی در مرورگر انجام می‌شود؛ ابعاد و کادر تصویر حفظ می‌شود، نسخه جدید با فرمت WebP ساخته می‌شود و فایل قبلی حذف یا بازنویسی نمی‌شود. تصاویر GIF و SVG عمداً دست‌نخورده می‌مانند.</p>
  </div>;
}
