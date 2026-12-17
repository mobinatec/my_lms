import React, { useEffect, useMemo, useRef, useState } from 'react';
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

const normalizeSearch = (value) => String(value || '').toLocaleLowerCase('fa')
  .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').trim();

export default function Portfolio() {
  const [items, setItems] = useState([]);
  const [active, setActive] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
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

  useEffect(() => {
    getSiteSettings().then((value) => setSettings(normalizeSiteSettings(value))).catch(() => {});
    setLoading(true);
    getPortfolio()
      .then((value) => setItems(Array.isArray(value) ? value : []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const filteredItems = useMemo(() => {
    const term = normalizeSearch(searchTerm);
    return items.filter((item) => {
      const matchesCategory = active === 'all' || item.category === active;
      if (!matchesCategory) return false;
      if (!term) return true;
      const searchable = normalizeSearch([
        item.title, item.summary, item.client, item.category,
        ...(Array.isArray(item.stack) ? item.stack : []),
        ...(Array.isArray(item.features) ? item.features : []),
      ].join(' '));
      return searchable.includes(term);
    });
  }, [items, active, searchTerm]);

  const pageItems = filteredItems.slice((page - 1) * pageSize, page * pageSize);

  const updateSearch = (value) => {
    setSearchTerm(value);
    setPage(1);
  };

  const updateCategory = (key) => {
    setActive(key);
    setPage(1);
  };

  return <>
    <div className="page-header">
      <div className="container">
        <h1>{settings?.content?.portfolio?.title || 'نمونه‌کارهای طراحی سایت و نرم‌افزار'}</h1>
        <p>{settings?.content?.portfolio?.description || 'نمونه پروژه‌های طراحی وب‌سایت، توسعه نرم‌افزار و سامانه‌های اختصاصی مبینا فناوران را بررسی کنید.'}</p>
      </div>
    </div>
    <section className="section">
      <div className="container">
        <div className="portfolio-discovery" ref={portfolioTopRef}>
          <div className="portfolio-search-box">
            <span className="portfolio-search-icon" aria-hidden="true">⌕</span>
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => updateSearch(event.target.value)}
              placeholder="جست‌وجو در عنوان، توضیحات و فناوری‌های پروژه‌ها..."
              aria-label="جست‌وجو در نمونه‌کارها"
            />
            {searchTerm && <button type="button" className="portfolio-search-clear" onClick={() => updateSearch('')} aria-label="پاک کردن جست‌وجو">×</button>}
            <span className="portfolio-search-hint">جست‌وجوی سریع</span>
          </div>
          <div className="portfolio-discovery-bottom">
            <div className="portfolio-filters" aria-label="فیلتر دسته‌بندی نمونه‌کارها">
              {categories(settings).map(c => <button key={c.key} type="button" className={`filter-btn${active === c.key ? ' active' : ''}`} onClick={() => updateCategory(c.key)}>{c.label}</button>)}
            </div>
            <p className="portfolio-result-count" aria-live="polite">
              {loading ? 'در حال دریافت نمونه‌کارها...' : `نمایش ${filteredItems.length.toLocaleString('fa-IR')} مورد از ${items.length.toLocaleString('fa-IR')} نمونه‌کار`}
            </p>
          </div>
        </div>
        {loading ? <p className="state-msg">{settings?.content?.portfolio?.loading || 'در حال بارگذاری نمونه‌کارها...'}</p> :
          filteredItems.length === 0 ? <div className="portfolio-empty-state"><span>⌕</span><h3>نمونه‌کاری پیدا نشد</h3><p>عبارت جست‌وجو یا دسته‌بندی انتخاب‌شده را تغییر دهید.</p><button type="button" className="filter-btn" onClick={() => { updateSearch(''); updateCategory('all'); }}>پاک کردن جست‌وجو و فیلترها</button></div> :
          <div className="grid grid-3">
            {pageItems.map(item => item.demoType === 'parts-procurement' ? <PartsPortfolioCard item={item} key={item.id} /> : <PortfolioCard key={item.id} item={item} />)}
          </div>}
        {!loading && filteredItems.length > 0 && <Pagination page={page} pageSize={pageSize} totalItems={filteredItems.length} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} forceVisible />}
      </div>
    </section>
  </>;
}
