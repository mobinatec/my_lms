import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

export function notify(message, type, duration = 4200, action = null) {
  if (!message) return;
  const text = String(message);
  const resolvedType = type || (/موفق|ثبت شد|ذخیره شد|حذف شد|انجام شد|آماده شد|ارسال شد|ساخته شد|فعال شد|پرداخت با موفقیت/i.test(text) ? 'success' : /خطا|ناموفق|یافت نشد|وارد کنید|الزامی|مجاز نیست|نیست$/i.test(text) ? 'error' : 'info');
  window.dispatchEvent(new CustomEvent('codesazan:notify', { detail: { message: text, type: resolvedType, duration, action } }));
}

export default function NotificationCenter() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const onNotify = (event) => {
      const detail = event.detail || {};
      window.requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0, behavior: 'smooth' }));
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const message = detail.message || 'عملیات انجام شد.';
      const needsLogin = /ابتدا وارد حساب کاربری خود شوید/.test(message);
      const action = detail.action || (needsLogin ? { label: 'ورود / ثبت نام', to: '/auth' } : null);
      const item = { id, message, type: detail.type || 'info', action };
      setItems((current) => [...current.slice(-3), item]);
      window.setTimeout(() => setItems((current) => current.filter((x) => x.id !== id)), detail.duration || 4200);
    };
    window.addEventListener('codesazan:notify', onNotify);
    return () => window.removeEventListener('codesazan:notify', onNotify);
  }, []);

  if (!items.length) return null;
  return (
    <div className="global-notifications" aria-live="polite" aria-atomic="false">
      {items.map((item) => (
        <div className={`global-notification ${item.type}`} role="alert" key={item.id}>
          <span className="global-notification-icon">{item.type === 'success' ? '✓' : item.type === 'error' ? '!' : item.type === 'warning' ? '⚠' : 'i'}</span>
          <div className="global-notification-content"><span>{item.message}</span>{item.action?.to && <a className="global-notification-action" href={item.action.to} role="button">{item.action.label || 'ورود / ثبت نام'}</a>}</div>
          <button type="button" aria-label="بستن" onClick={() => setItems((current) => current.filter((x) => x.id !== item.id))}>×</button>
        </div>
      ))}
    </div>
  );
}
