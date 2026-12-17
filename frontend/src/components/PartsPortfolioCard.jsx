import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

const portfolioSlug = (item) => { const title = String(item?.title || '').trim().toLowerCase().replace(/[^\u0600-\u06FF\w\s-]/g, '').replace(/[\s_]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, ''); return `${item?.id}-${title}`; };

const money = value => new Intl.NumberFormat('fa-IR').format(Number(value) || 0) + ' تومان';

export default function PartsPortfolioCard({ item }) {
  const gallery = item.demoGallery?.length ? item.demoGallery : (item.images || []).map(src => ({ src, title: item.title }));
  const products = Array.isArray(item.demoProducts) ? item.demoProducts : [];
  const vehicles = [...new Set(products.map(product => product.vehicle).filter(Boolean))];
  const categories = [...new Set(products.map(product => product.category).filter(Boolean))];
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('catalog');
  const [photo, setPhoto] = useState(0);
  const [query, setQuery] = useState('');
  const [vehicle, setVehicle] = useState('همه خودروها');
  const [category, setCategory] = useState('همه دسته‌ها');
  const [compare, setCompare] = useState([]);
  const [rfq, setRfq] = useState(null);
  const [qty, setQty] = useState(1);
  const [sent, setSent] = useState(false);
  const liveUrl = item.liveUrl && item.liveUrl !== '#' ? item.liveUrl : null;

  const visible = useMemo(() => products.filter(product =>
    (vehicle === 'همه خودروها' || product.vehicle === vehicle) &&
    (category === 'همه دسته‌ها' || product.category === category) &&
    [product.name, product.brand, product.oem].join(' ').toLowerCase().includes(query.toLowerCase())
  ), [products, query, vehicle, category]);

  const show = () => { setOpen(true); setTab('catalog'); };
  const toggleCompare = id => setCompare(current =>
    current.includes(id) ? current.filter(value => value !== id) : current.length < 3 ? [...current, id] : current
  );

  return <>
    <article className="portfolio-card-v2" style={{ '--accent': item.accent || '#e0a23b' }} role="button" tabIndex={0}
      onClick={show} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') show(); }}>
      <div className="portfolio-art">
        {gallery[0]?.src && <img src={gallery[0].src} alt={item.imageAlt || item.title} loading="lazy" decoding="async" />}
        <span className="art-year">{item.year || ''}</span><span className="art-arrow">↗</span>
        <span className="portfolio-demo-chip">مشاهده دمو</span>
      </div>
      <div className="portfolio-body">
        <div className="portfolio-topline"><span>{item.client || 'مبینا فناوران'}</span><span>B2B</span></div>
        <h3>{item.title}</h3>
        <p>{item.summary}</p>
        <div className="portfolio-bottom">
          <div className="stack-row">{(item.stack || []).slice(0, 3).map(tech => <span className="badge" key={tech}>{tech}</span>)}</div>
          <div className="portfolio-actions">
            <button type="button" className="portfolio-view gallery-trigger" onClick={event => { event.stopPropagation(); show(); }}>مشاهده دمو و گالری ↗</button><Link className="portfolio-live-link" to={`/portfolio/${portfolioSlug(item)}`} onClick={event => event.stopPropagation()}>جزئیات پروژه و معرفی کامل ↗</Link>
            {liveUrl && <a className="portfolio-live-link" href={liveUrl} target="_blank" rel="noreferrer" onClick={event => event.stopPropagation()}>{item.liveLabel || 'مشاهده سایت اصلی'} ↗</a>}
          </div>
        </div>
      </div>
    </article>

    {open && <div className="modal-backdrop portfolio-demo-backdrop" onClick={() => setOpen(false)}>
      <div className="editor-modal portfolio-modal" onClick={event => event.stopPropagation()}>
        <div className="panel-title">
          <div><h2>{item.title}</h2><span className="muted">{item.demoDescription || 'محیط نمایشی با داده نمونه'}</span></div>
          <button type="button" aria-label="بستن" onClick={() => setOpen(false)}>×</button>
        </div>
        <div className="portfolio-demo-tabs">
          <button className={tab === 'catalog' ? 'active' : ''} onClick={() => setTab('catalog')}>کاتالوگ و جست‌وجو</button>
          <button className={tab === 'compare' ? 'active' : ''} onClick={() => setTab('compare')}>مقایسه ({compare.length})</button>
          <button className={tab === 'gallery' ? 'active' : ''} onClick={() => setTab('gallery')}>گالری تصاویر</button>
          {liveUrl && <a className="btn btn-primary" href={liveUrl} target="_blank" rel="noreferrer">سایت اصلی ↗</a>}
        </div>

        {tab === 'catalog' && <section dir="rtl" style={{ padding: 22, background: 'var(--bg)', margin: 16, borderRadius: 16 }}>
          <small style={{ color: 'var(--cyan)' }}>AUTO PARTS PROCUREMENT</small>
          <h3>کاتالوگ قطعات خودرو</h3>
          <p style={{ color: 'var(--muted)', margin: '6px 0 16px' }}>جست‌وجو بر اساس نام، برند و کد OEM؛ فیلتر بر اساس خودروی سازگار.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 10 }}>
            <input aria-label="جست‌وجوی قطعه" placeholder="نام قطعه، برند یا OEM..." value={query} onChange={event => setQuery(event.target.value)} />
            <select aria-label="انتخاب خودرو" value={vehicle} onChange={event => setVehicle(event.target.value)}>
              <option>همه خودروها</option>{vehicles.map(value => <option key={value}>{value}</option>)}
            </select>
            <select aria-label="دسته‌بندی" value={category} onChange={event => setCategory(event.target.value)}>
              <option>همه دسته‌ها</option>{categories.map(value => <option key={value}>{value}</option>)}
            </select>
          </div>
          <p style={{ margin: '14px 0 8px', fontWeight: 700 }}>{visible.length} قطعه نمونه</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(205px,1fr))', gap: 12 }}>
            {visible.map(product => <article key={product.id} style={{ padding: 14, border: '1px solid var(--line)', borderRadius: 13, background: 'var(--surface)' }}>
              {gallery[1]?.src && <img src={gallery[1].src} alt="" style={{ height: 65, width: '100%', objectFit: 'contain', background: 'var(--surface-2)', borderRadius: 9 }} />}
              <b>{product.name}</b>
              <p style={{ fontSize: '.78rem', color: 'var(--muted)' }}>برند {product.brand} · OEM: {product.oem}</p>
              <small>سازگار با {product.vehicle}</small>
              <div style={{ fontWeight: 800, margin: '8px 0' }}>{money(product.price)}</div>
              <small style={{ color: product.stock ? '#16a36a' : '#d18a30' }}>{product.stock ? 'موجودی نمونه: ' + product.stock : 'نیازمند استعلام موجودی'}</small>
              <div style={{ display: 'flex', gap: 7, marginTop: 10, flexWrap: 'wrap' }}>
                <button className="btn btn-primary" onClick={() => { setRfq(product); setSent(false); setQty(1); setTab('rfq'); }}>استعلام قیمت</button>
                <button className="btn btn-outline" onClick={() => toggleCompare(product.id)}>{compare.includes(product.id) ? 'حذف از مقایسه' : 'مقایسه'}</button>
              </div>
            </article>)}
          </div>
        </section>}

        {tab === 'compare' && <section dir="rtl" style={{ padding: 24 }}>
          <h3>مقایسه قطعات انتخاب‌شده</h3>
          {products.filter(product => compare.includes(product.id)).map(product => <div className="card" key={product.id} style={{ marginTop: 10 }}>
            <b>{product.name}</b><p>{product.brand} · {product.oem} · {product.vehicle} · {money(product.price)}</p>
          </div>)}
          {!compare.length && <p>برای مقایسه، قطعات را از کاتالوگ انتخاب کنید.</p>}
          <button className="btn btn-outline" onClick={() => setTab('catalog')}>بازگشت به کاتالوگ</button>
        </section>}

        {tab === 'rfq' && <section dir="rtl" style={{ padding: 24 }}>
          <h3>درخواست استعلام قیمت</h3>
          <p style={{ color: 'var(--muted)', margin: '8px 0 16px' }}>این گردش‌کار نمایشی است و به تأمین‌کننده یا سامانه عملیاتی ارسال نمی‌شود.</p>
          {rfq && <div className="card" style={{ maxWidth: 500 }}>
            <b>{rfq.name}</b><p>{rfq.vehicle} · کد OEM: {rfq.oem}</p>
            <label>تعداد موردنیاز<input type="number" min="1" max="99" value={qty} onChange={event => setQty(Math.max(1, Math.min(99, Number(event.target.value) || 1)))} /></label>
            {sent ? <p style={{ color: 'var(--cyan)', marginTop: 12 }}>درخواست آزمایشی آماده شد. برای ثبت واقعی وارد سایت اصلی شوید.</p> :
              <button className="btn btn-primary" style={{ marginTop: 14 }} onClick={() => setSent(true)}>ثبت درخواست آزمایشی</button>}
            {liveUrl && <a className="btn btn-outline" style={{ marginInlineStart: 8 }} href={liveUrl} target="_blank" rel="noreferrer">ثبت واقعی در سامانه</a>}
          </div>}
        </section>}

        {tab === 'gallery' && <>{gallery.length > 0 ? <>
          <div className="portfolio-gallery-main">
            <button className="gallery-nav" onClick={() => setPhoto((photo + gallery.length - 1) % gallery.length)}>‹</button>
            <div><img src={gallery[photo].src} alt={gallery[photo].title || item.title} />
              <p style={{ textAlign: 'center', color: 'var(--muted)', marginTop: 8 }}>{gallery[photo].title || item.title}</p>
            </div>
            <button className="gallery-nav" onClick={() => setPhoto((photo + 1) % gallery.length)}>›</button>
          </div>
          <div className="portfolio-thumbs">{gallery.map((image, index) => <button type="button" key={image.src} className={photo === index ? 'active' : ''} onClick={() => setPhoto(index)}><img src={image.src} alt={image.title || ''} /></button>)}</div>
        </> : <p>تصویری برای این پروژه ثبت نشده است.</p>}</>}

        <small className="demo-disclaimer">داده‌های این دمو نمونه‌اند؛ قیمت، موجودی، استعلام و سفارش واقعی فقط در سایت اصلی معتبر است.</small>
      </div>
    </div>}
  </>;
}
