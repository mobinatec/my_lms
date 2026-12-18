import React, { useEffect, useState } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import ThemeSwitcher from './ThemeSwitcher.jsx';
import { getSiteSettings } from '../api/client.js';
import { normalizeSiteSettings } from '../utils/normalizeSiteSettings.js';

const links = [
  { to: '/', key: 'home', label: 'خانه' },
  { to: '/services', key: 'services', label: 'خدمات' },
  { to: '/portfolio', key: 'portfolio', label: 'نمونه‌کارها' },
  { to: '/courses#learning-path', key: 'courses', label: 'دوره‌ها' },
  { to: '/subscriptions', key: 'subscriptions', label: 'اشتراک‌ها' },
  { to: '/blog', key: 'blog', label: 'وبلاگ' },
  { to: '/about#team', key: 'about', label: 'تیم ما' },
  { to: '/contact', key: 'contact', label: 'تماس' },
];

function readStoredUser(storage, key) {
  try {
    const value = storage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export default function Header() {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const user = readStoredUser(localStorage, 'codesazan-user');
  const adminSession = readStoredUser(sessionStorage, 'codesazan-admin-user');
  const activeUser = adminSession?.role === 'admin' ? adminSession : user;

  useEffect(() => {
    getSiteSettings().then((next) => {
      setSettings(normalizeSiteSettings(next));
      if (next?.favicon) {
        let link = document.querySelector('link[data-codesazan-favicon]');
        if (!link) { link = document.createElement('link'); link.rel = 'icon'; link.dataset.codesazanFavicon = '1'; document.head.appendChild(link); }
        link.href = next.favicon;
      }
    }).catch(() => {});
  }, []);

  const scrollTopIfCurrentRoute = (to) => {
    if (location.pathname === to && !location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    }
    setOpen(false);
  };

  const logout = () => {
    if (adminSession?.role === 'admin') {
      sessionStorage.removeItem('codesazan-admin-token');
      sessionStorage.removeItem('codesazan-admin-user');
      navigate('/admin/login');
      return;
    }
    localStorage.removeItem('codesazan-user');
    localStorage.removeItem('codesazan-user-token');
    navigate('/auth');
  };

  return (
    <header className="site-header">
      <div className="container header-inner">
        <NavLink to="/" className="brand" onClick={() => scrollTopIfCurrentRoute('/')}>
          {settings?.logo ? (
            <img src={settings.logo} alt="مبینا فناوران" className="site-logo" />
          ) : (
            <span className="brand-mark">&lt;/&gt;</span>
          )}
          <span>{'مبینا فناوران'}</span>
        </NavLink>

        <nav className="nav-links" aria-label="ناوبری اصلی">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              onClick={() => scrollTopIfCurrentRoute(link.to)}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              {link.key === 'about' ? 'تیم ما' : (link.key === 'courses' ? 'دوره‌ها' : (settings?.content?.global?.[link.key] || link.label))}
            </NavLink>
          ))}
        </nav>

        <div className="header-actions">
          <ThemeSwitcher />
          {activeUser ? (
            <>
              <Link to="/cart" className="btn btn-outline cart-link">🛒 {settings?.content?.global?.cart || 'سبد'}</Link>
              <Link
                to={activeUser.role === 'admin' ? '/admin' : activeUser.role === 'teacher' ? '/teacher' : activeUser.role === 'employee' ? '/employee' : '/account'}
                className="btn btn-outline user-hub"
              >
                <span className="header-profile-avatar">{activeUser.profile?.photo ? <img src={activeUser.profile.photo} alt="" /> : (activeUser.name || 'ک').slice(0,1)}</span>
                <span>{activeUser.name} · {settings?.content?.global?.panel || 'پنل'}</span>
              </Link>
              <button className="icon-btn" title="خروج" onClick={logout}>↪</button>
            </>
          ) : (
            <Link to="/auth" className="btn btn-primary header-cta">{settings?.content?.global?.login || 'ثبت‌نام / ورود'}</Link>
          )}
        </div>

        <button className="menu-toggle" aria-label="باز کردن منو" onClick={() => setOpen((value) => !value)}>☰</button>
      </div>

      {open && (
        <div className="mobile-nav container">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => scrollTopIfCurrentRoute(link.to)}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              {link.key === 'about' ? 'تیم ما' : (link.key === 'courses' ? 'دوره‌ها' : (settings?.content?.global?.[link.key] || link.label))}
            </NavLink>
          ))}
          {activeUser && <Link to="/cart" onClick={() => setOpen(false)}>{settings?.content?.global?.cart || 'سبد خرید'}</Link>}
          <Link to={activeUser ? (activeUser.role === 'admin' ? '/admin' : activeUser.role === 'teacher' ? '/teacher' : activeUser.role === 'employee' ? '/employee' : '/account') : '/auth'} onClick={() => setOpen(false)}>
            {activeUser ? 'پنل من' : (settings?.content?.global?.login || 'ثبت‌نام / ورود')}
          </Link>
          {activeUser && <button type="button" className="mobile-nav-logout" onClick={() => { setOpen(false); logout(); }}>خروج از حساب</button>}
        </div>
      )}
    </header>
  );
}
