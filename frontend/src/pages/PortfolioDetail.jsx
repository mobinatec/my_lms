import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getPortfolio } from '../api/client.js';

export const portfolioSlug = (item) => {
  const title = String(item?.title || '').trim().toLowerCase()
    .replace(/[^\\u0600-\\u06FF\\w\\s-]/g, '')
    .replace(/[\\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return `${item?.id}-${title}`;
};

const categoryLabel = (category) => ({
  mobile: 'اپلیکیشن موبایل',
  corporate: 'وب‌سایت شرکتی',
  web: 'سامانه و وب‌اپلیکیشن',
}[category] || 'طراحی و توسعه نرم‌افزار');

const asImage = (image, item, index) => {
  const normalized = typeof image === 'string' ? { src: image } : (image || {});
  return {
    ...normalized,
    src: normalized.src || normalized.url || '',
    alt: normalized.alt || normalized.title || item.imageAlt || `${item.title} - تصویر ${index + 1}`,
    title: normalized.title || (index === 0 ? item.imageCaption : ''),
  };
};

export default function PortfolioDetail() {
  const { slug = '' } = useParams();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    getPortfolio()
      .then((data) => { if (active) setItems(Array.isArray(data) ? data : []); })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const item = useMemo(() => items.find((entry) => portfolioSlug(entry) === slug), [items, slug]);
  const images = useMemo(() => {
    if (!item) return [];
    const source = item.demoGallery?.length ? item.demoGallery : (item.images || []);
    return source.map((image, index) => asImage(image, item, index)).filter(image => image.src);
  }, [item]);

  if (loading) return <section className="section"><div className="container"><p className="state-msg">در حال بارگذاری جزئیات نمونه‌کار...</p></div></section>;
  if (failed || !item) return <section className="section"><div className="container"><h1>نمونه‌کار پیدا نشد</h1><p>این پروژه در حال حاضر در دسترس نیست.</p><Link className="btn btn-primary" to="/portfolio">بازگشت به نمونه‌کارها</Link></div></section>;

  const isDemo = item.client === 'پروژه نمونه' || item.demoType === 'showcase';
  const summary = item.summary || `معرفی ${item.title} در مجموعه نمونه‌کارهای مبینا فناوران.`;
  const longDescription = item.longDescription || (isDemo
    ? `این صفحه یک سناریوی نمایشی برای ${item.title} را معرفی می‌کند. در این طرح، ${summary} هدف از نمایش این نمونه، روشن‌کردن ساختار تجربه کاربری، بخش‌های اصلی محصول و مسیرهای قابل بررسی در یک پیش‌نمایش تعاملی است؛ داده‌های نمایشی نباید به‌عنوان اطلاعات عملیاتی یا عملکرد یک مشتری واقعی برداشت شوند.`
    : `${summary} این معرفی، دامنه کلی محصول، قابلیت‌های ثبت‌شده و فناوری‌های درج‌شده برای پروژه را در یک صفحه مستقل گردآوری می‌کند تا مسیر بررسی و ارزیابی آن روشن‌تر باشد.`);
  const modules = Array.isArray(item.features) && item.features.length
    ? item.features
    : (Array.isArray(item.demoData?.modules) ? item.demoData.modules : []);
  const related = items.filter((entry) => entry.id !== item.id && entry.category === item.category).slice(0, 3);

  return <article className="section portfolio-detail-page">
    <div className="container">
      <nav aria-label="مسیر صفحه" className="portfolio-breadcrumb">
        <Link to="/">خانه</Link><span>/</span><Link to="/portfolio">نمونه‌کارها</Link><span>/</span><span>{item.title}</span>
      </nav>

      <header className="portfolio-detail-header">
        <p className="portfolio-detail-eyebrow">{categoryLabel(item.category)}</p>
        <h1>{item.title}</h1>
        <p>{summary}</p>
        <div className="portfolio-detail-meta">
          {item.year && <span>سال: {item.year}</span>}
          {item.stack?.length > 0 && <span>فناوری‌ها: {item.stack.join('، ')}</span>}
          <span>{isDemo ? 'دموی مفهومی' : 'نمونه‌کار'}</span>
        </div>
        {isDemo && <p className="portfolio-detail-notice">این مورد یک دموی نمایشی است؛ نام مشتری، نتایج تجاری و آمار عملکرد واقعی برای آن ادعا نمی‌شود.</p>}
      </header>

      {images.length > 0 && <section className="portfolio-detail-gallery" aria-label="تصاویر پروژه">
        {images.map((image, index) => <figure key={image.src + '-' + index} className={index === 0 ? 'portfolio-detail-image-main' : ''}>
          <img src={image.src} alt={image.alt} loading={index === 0 ? 'eager' : 'lazy'} decoding="async" />
          {image.title && <figcaption>{image.title}</figcaption>}
        </figure>)}
      </section>}

      <section className="portfolio-detail-section">
        <h2>معرفی و شرح پروژه</h2>
        <p>{longDescription}</p>
      </section>

      {item.challenge && <section className="portfolio-detail-section">
        <h2>نیاز و مسئله</h2><p>{item.challenge}</p>
      </section>}
      {item.solution && <section className="portfolio-detail-section">
        <h2>رویکرد و راهکار</h2><p>{item.solution}</p>
      </section>}

      {modules.length > 0 && <section className="portfolio-detail-section">
        <h2>قابلیت‌ها و بخش‌های اصلی</h2>
        <ul className="portfolio-detail-feature-list">{modules.map((feature, index) => <li key={feature + index}>{feature}</li>)}</ul>
        {isDemo && <p className="muted">این موارد قابلیت‌ها و سناریوهای نمایش‌داده‌شده در پیش‌نمایش هستند و لزوماً به معنی استقرار عملیاتی یا استفاده مشتری نیستند.</p>}
      </section>}

      {item.audience && <section className="portfolio-detail-section">
        <h2>مخاطبان و موارد استفاده</h2><p>{item.audience}</p>
      </section>}
      {item.deliverables && <section className="portfolio-detail-section">
        <h2>خروجی‌ها و محدوده قابل ارائه</h2><p>{item.deliverables}</p>
      </section>}
      {item.demoDescription && <section className="portfolio-detail-section">
        <h2>درباره پیش‌نمایش</h2><p>{item.demoDescription}</p>
      </section>}

      {item.stack?.length > 0 && <section className="portfolio-detail-section">
        <h2>فناوری‌های معرفی‌شده</h2>
        <ul className="portfolio-detail-stack">{item.stack.map((tech) => <li key={tech}>{tech}</li>)}</ul>
      </section>}

      <div className="portfolio-detail-actions">
        {item.liveUrl && item.liveUrl !== '#' && <a className="btn btn-primary" href={item.liveUrl} target="_blank" rel="noopener noreferrer">{item.liveLabel || 'مشاهده نسخه آنلاین'} ↗</a>}
        {item.demoUrl && item.demoUrl !== '#' && <a className="btn btn-outline" href={item.demoUrl} target="_blank" rel="noopener noreferrer">مشاهده دمو ↗</a>}
        <Link className="btn btn-outline" to="/contact">درخواست مشاوره برای پروژه مشابه</Link>
        <Link className="btn btn-outline" to="/portfolio">بازگشت به همه نمونه‌کارها</Link>
      </div>

      {related.length > 0 && <section className="portfolio-related">
        <h2>نمونه‌کارهای مرتبط</h2>
        <div className="grid grid-3">{related.map((entry) => {
          const cover = entry.images?.[0];
          const coverSrc = typeof cover === 'string' ? cover : cover?.src;
          return <Link className="card portfolio-related-card" key={entry.id} to={`/portfolio/${portfolioSlug(entry)}`}>
            {coverSrc && <img src={coverSrc} alt={entry.imageAlt || entry.title} loading="lazy" decoding="async" />}
            <h3>{entry.title}</h3><p>{entry.summary}</p><span>مشاهده جزئیات ↗</span>
          </Link>;
        })}</div>
      </section>}
    </div>
  </article>;
}
