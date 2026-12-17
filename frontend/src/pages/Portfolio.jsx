import React, { useEffect, useMemo, useRef, useState } from 'react';
import { normalizeSiteSettings } from '../utils/normalizeSiteSettings.js';
import PortfolioCard from '../components/PortfolioCard.jsx';
import PartsPortfolioCard from '../components/PartsPortfolioCard.jsx';
import Pagination from '../components/Pagination.jsx';
import { getPortfolio, getSiteSettings } from '../api/client.js';

const normalizeSearch = (value) => String(value || '').toLocaleLowerCase('fa')
  .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').trim();

const categoryLabels = (settings) => ({
  all: settings?.content?.portfolio?.filterAll || 'همه پروژه‌ها',
  web: settings?.content?.portfolio?.filterWeb || 'طراحی وب و سامانه',
  mobile: settings?.content?.portfolio?.filterMobile || 'اپلیکیشن موبایل',
  corporate: settings?.content?.portfolio?.filterCorporate || 'وب‌سایت شرکتی',
});

export default function Portfolio() {
  const [items, setItems] = useState([]);
  const [active, setActive] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [year, setYear] = useState('all');
  const [technology, setTechnology] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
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

  const labels = categoryLabels(settings);
  const categoryCounts = useMemo(() => items.reduce((counts, item) => {
    counts[item.category] = (counts[item.category] || 0) + 1;
    return counts;
  }, {}), [items]);
  const years = useMemo(() => [...new Set(items.map(item => item.year).filter(Boolean))].sort((a, b) => b - a), [items]);
  const technologies = useMemo(() => [...new Set(items.flatMap(item => Array.isArray(item.stack) ? item.stack : []))].sort((a, b) => a.localeCompare(b, 'fa')), [items]);

  const filteredItems = useMemo(() => {
    const term = normalizeSearch(searchTerm);
    const filtered = items.filter((item) => {
      if (active !== 'all' && item.category !== active) return false;
      if (year !== 'all' && String(item.year) !== year) return false;
      if (technology !== 'all' && !(item.stack || []).includes(technology)) return false;
      if (!term) return true;
      const searchable = normalizeSearch([
        item.title, item.summary, item.client, item.category, item.year,
        ...(Array.isArray(item.stack) ? item.stack : []),
        ...(Array.isArray(item.features) ? item.features : []),
      ].join(' '));
      return searchable.includes(term);
    });
    return filtered.sort((a, b) => {
      if (sortBy === 'oldest') return Number(a.year || 0) - Number(b.year || 0);
      if (sortBy === 'title') return String(a.title || '').localeCompare(String(b.title || ''), 'fa');
      return Number(b.year || 0) - Number(a.year || 0);
    });
  }, [items, active, searchTerm, year, technology, sortBy]);

  const pageCount = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pageItems = filteredItems.slice((safePage - 1) * pageSize, safePage * pageSize);
  const hasFilters = Boolean(searchTerm || active !== 'all' || year !== 'all' || technology !== 'all' || sortBy !== 'newest');

  const resetFilters = () => {
    setSearchTerm('');
    setActive('all');
    setYear('all');
    setTechnology('all');
    setSortBy('newest');
    setPage(1);
  };
  const changeFilter = (setter) => (value) => {
    setter(value);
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
        <div className="portfolio-explorer" ref={portfolioTopRef}>
          <div className="portfolio-explorer-heading">
            <div>
              <span className="portfolio-explorer-eyebrow">PROJECT EXPLORER</span>
              <h2>پروژه موردنظرتان را پیدا کنید</h2>
              <p>در نمونه‌کارها جست‌وجو کنید یا با فیلترهای تخصصی، نتایج را دقیق‌تر کنید.</p>
            </div>
            <div className="portfolio-total-stat">
              <strong>{items.length.toLocaleString('fa-IR')}</strong>
              <span>پروژه ثبت‌شده</span>
            </div>
          </div>

          <div className="portfolio-search-panel">
            <div className="portfolio-search-panel-heading">
              <div>
                <span className="portfolio-search-panel-label">جست‌وجوی هوشمند</span>
                <p>عنوان پروژه، فناوری یا حوزه فعالیت را وارد کنید</p>
              </div>
              <span className="portfolio-search-panel-hint">نتایج به‌صورت زنده نمایش داده می‌شوند</span>
            </div>
            <div className="portfolio-explorer-search">
              <span className="portfolio-explorer-search-icon" aria-hidden="true">⌕</span>
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => changeFilter(setSearchTerm)(event.target.value)}
                placeholder="مثلاً طراحی سایت، اپلیکیشن، React، فروشگاه اینترنتی..."
                aria-label="جست‌وجو در نمونه‌کارها"
              />
              {searchTerm && <button className="portfolio-search-clear" type="button" onClick={() => changeFilter(setSearchTerm)('')} aria-label="پاک کردن عبارت جست‌وجو">×</button>}
              <button className="portfolio-search-submit" type="button" onClick={() => setPage(1)}>
                <span aria-hidden="true">⌕</span> جست‌وجو
              </button>
            </div>
          </div>

          <div className="portfolio-discovery-bottom portfolio-explorer-categories">
            <div className="portfolio-filters" role="group" aria-label="فیلتر دسته‌بندی نمونه‌کارها">
              {['all', 'web', 'mobile', 'corporate'].map(key => (
                <button
                  key={key}
                  type="button"
                  className={`filter-btn${active === key ? ' active' : ''}`}
                  onClick={() => changeFilter(setActive)(key)}
                  aria-pressed={active === key}
                >
                  {labels[key]}
                </button>
              ))}
            </div>
            <div className="portfolio-category-meta">
              <p className="portfolio-result-count" aria-live="polite">
                {filteredItems.length.toLocaleString('fa-IR')} مورد از {items.length.toLocaleString('fa-IR')} نمونه‌کار
              </p>
              <details className="portfolio-advanced-details">
                <summary><span aria-hidden="true">☷</span> فیلتر پیشرفته <span className="portfolio-advanced-chevron" aria-hidden="true">⌄</span></summary>
                <div className="portfolio-filter-toolbar portfolio-advanced-panel">
                  <div className="portfolio-filter-title"><span aria-hidden="true">⚙</span><strong>تنظیم دقیق نتایج</strong><small>سال، فناوری و ترتیب نمایش</small></div>
                  <div className="portfolio-filter-fields">
              <label>
                <span>سال اجرا</span>
                <select value={year} onChange={event => changeFilter(setYear)(event.target.value)}>
                  <option value="all">تمام سال‌ها</option>
                  {years.map(value => <option key={value} value={String(value)}>{Number(value).toLocaleString('fa-IR')}</option>)}
                </select>
              </label>
              <label>
                <span>فناوری</span>
                <select value={technology} onChange={event => changeFilter(setTechnology)(event.target.value)}>
                  <option value="all">همه فناوری‌ها</option>
                  {technologies.map(value => <option key={value} value={value}>{value}</option>)}
                </select>
              </label>
              <label>
                <span>مرتب‌سازی</span>
                <select value={sortBy} onChange={event => changeFilter(setSortBy)(event.target.value)}>
                  <option value="newest">جدیدترین پروژه‌ها</option>
                  <option value="oldest">قدیمی‌ترین پروژه‌ها</option>
                  <option value="title">عنوان پروژه (الفبا)</option>
                </select>
              </label>
                  </div>
                  <button type="button" className="portfolio-reset-filters" onClick={resetFilters} disabled={!hasFilters}>
                    <span aria-hidden="true">↺</span> پاک‌کردن فیلترها
                  </button>
                </div>
              </details>
            </div>
          </div>

          <div className="portfolio-explorer-footer">
            <p aria-live="polite"><strong>{filteredItems.length.toLocaleString('fa-IR')}</strong> پروژه پیدا شد <span>از مجموع {items.length.toLocaleString('fa-IR')} پروژه</span></p>
            {hasFilters && <div className="portfolio-active-filters">
              {searchTerm && <button type="button" onClick={() => changeFilter(setSearchTerm)('')}>جست‌وجو: {searchTerm} <b>×</b></button>}
              {active !== 'all' && <button type="button" onClick={() => changeFilter(setActive)('all')}>{labels[active]} <b>×</b></button>}
              {year !== 'all' && <button type="button" onClick={() => changeFilter(setYear)('all')}>سال {Number(year).toLocaleString('fa-IR')} <b>×</b></button>}
              {technology !== 'all' && <button type="button" onClick={() => changeFilter(setTechnology)('all')}>{technology} <b>×</b></button>}
              {sortBy !== 'newest' && <button type="button" onClick={() => changeFilter(setSortBy)('newest')}>{sortBy === 'oldest' ? 'قدیمی‌ترین' : 'مرتب‌سازی الفبایی'} <b>×</b></button>}
            </div>}
          </div>
        </div>

        {loading ? <p className="state-msg">{settings?.content?.portfolio?.loading || 'در حال بارگذاری نمونه‌کارها...'}</p> :
          filteredItems.length === 0 ? <div className="portfolio-empty-state"><span>⌕</span><h3>نمونه‌کاری پیدا نشد</h3><p>ترکیب فیلترها یا عبارت جست‌وجو نتیجه‌ای نداشت. معیارها را تغییر دهید.</p><button type="button" className="portfolio-reset-filters" onClick={resetFilters}>پاک‌کردن همه فیلترها</button></div> :
          <div className="grid grid-3">
            {pageItems.map(item => item.demoType === 'parts-procurement' ? <PartsPortfolioCard item={item} key={item.id} /> : <PortfolioCard key={item.id} item={item} />)}
          </div>}
        {!loading && filteredItems.length > 0 && <Pagination page={safePage} pageSize={pageSize} totalItems={filteredItems.length} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} forceVisible />}
      </div>
    </section>
  </>;
}
