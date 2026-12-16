import React, { useEffect, useRef, useState } from 'react';
import { normalizeSiteSettings } from '../utils/normalizeSiteSettings.js';
import PortfolioCard from '../components/PortfolioCard.jsx';
import PartsPortfolioCard from '../components/PartsPortfolioCard.jsx';
import Pagination from '../components/Pagination.jsx';
import { getPortfolio, getSiteSettings } from '../api/client.js';

const categories = (settings) => [
  { key: 'all', label: settings?.content?.portfolio?.filterAll || 'همه' },
  { key: 'web', label: settings?.content?.portfolio?.filterWeb || 'وب' },
  { key: 'mobile', label: settings?.content?.portfolio?.filterMobile || 'موبایل' },
  { key: 'corporate', label: settings?.content?.portfolio?.filterCorporate || 'شرکتی' },
];

export default function Portfolio() {
  const [items, setItems] = useState([]);
  const [active, setActive] = useState('all');
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(9);
  const portfolioTopRef = useRef(null);
  const isInitialPage = useRef(true);

  useEffect(() => {
    if (isInitialPage.current) {
      isInitialPage.current = false;
      return;
    }
    const target = portfolioTopRef.current;
    if (!target) return;
    const header = document.querySelector('.site-header, header');
    const headerHeight = header?.getBoundingClientRect().height || 0;
    const top = target.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }, [page]);
  const pageItems = items.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    getSiteSettings().then((value) => setSettings(normalizeSiteSettings(value))).catch(() => {});
    setLoading(true);
    getPortfolio(active === 'all' ? undefined : active)
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [active]);


  return <>
    <div className="page-header">
      <div className="container">
        <h1>{settings?.content?.portfolio?.title || 'نمونه‌کارهای طراحی سایت و نرم‌افزار'}</h1>
        <p>{settings?.content?.portfolio?.description || 'نمونه پروژه‌های طراحی وب‌سایت، توسعه نرم‌افزار و سامانه‌های اختصاصی مبینا فناوران را بررسی کنید.'}</p>
      </div>
    </div>
    <section className="section">
      <div className="container">
        <div className="portfolio-filters" ref={portfolioTopRef}>
          {categories(settings).map(c => <button key={c.key} className={`filter-btn${active === c.key ? ' active' : ''}`} onClick={() => { setActive(c.key); setPage(1); }}>{c.label}</button>)}
        </div>
        {loading ? <p className="state-msg">{settings?.content?.portfolio?.loading || 'در حال بارگذاری نمونه‌کارها...'}</p> :
          (items.length === 0) ? <p className="state-msg">{settings?.content?.portfolio?.empty || 'نمونه‌کاری در این دسته یافت نشد.'}</p> :
          <div className="grid grid-3">
            {pageItems.map(item => item.demoType === 'parts-procurement' ? <PartsPortfolioCard item={item} key={item.id} /> : <PortfolioCard key={item.id} item={item} />)}
          </div>}
        {!loading && items.length > 0 && <Pagination page={page} pageSize={pageSize} totalItems={items.length} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} forceVisible />}
      </div>
    </section>
  </>;
}
