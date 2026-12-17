import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getPortfolio } from '../api/client.js';

export const portfolioSlug = (item) => {
  const title = String(item?.title || '').trim().toLowerCase()
    .replace(/[^\u0600-\u06FF\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return `${item?.id}-${title}`;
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
  const images = item?.demoGallery?.length
    ? item.demoGallery.map((image) => typeof image === 'string' ? { src: image } : image)
    : (item?.images || []).map((src) => typeof src === 'string' ? { src } : src);

  if (loading) return <section className="section"><div className="container"><p className="state-msg">در حال بارگذاری جزئیات نمونه‌کار...</p></div></section>;
  if (failed || !item) return <section className="section"><div className="container"><h1>نمونه‌کار پیدا نشد</h1><p>این پروژه در حال حاضر در دسترس نیست.</p><Link className="btn btn-primary" to="/portfolio">بازگشت به نمونه‌کارها</Link></div></section>;

  const isDemo = item.client === 'پروژه نمونه' || item.demoType === 'showcase';
  const description = item.summary || item.demoDescription || 'معرفی نمونه‌کار مبینا فناوران.';
  const related = items.filter((entry) => entry.id !== item.id && entry.category === item.category).slice(0, 3);

  return <article className="section portfolio-detail-page">
    <div className="container">
      <nav aria-label="مسیر صفحه" className="portfolio-breadcrumb">
        <Link to="/">خانه</Link><span>/</span><Link to="/portfolio">نمونه‌کارها</Link><span>/</span><span>{item.title}</span>
      </nav>
      <header className="portfolio-detail-header">
        <p className="portfolio-detail-eyebrow">{item.category === 'mobile' ? 'اپلیکیشن موبایل' : item.category === 'corporate' ? 'وب‌سایت و پرتال شرکتی' : 'طراحی سایت و توسعه نرم‌افزار'}</p>
        <h1>{item.title}</h1>
        <p>{description}</p>
        <div className="portfolio-detail-meta">
          {item.year && <span>سال: {item.year}</span>}
          {item.stack?.length > 0 && <span>فناوری‌ها: {item.stack.join('، ')}</span>}
          <span>{isDemo ? 'دموی مفهومی' : 'نمونه‌کار'}</span>
        </div>
        {isDemo && <p className="portfolio-detail-notice">این مورد یک دموی نمایشی است؛ اطلاعات مشتری، نتایج تجاری و آمار عملکرد واقعی برای آن ادعا نمی‌شود.</p>}
      </header>

      {images.length > 0 && <section className="portfolio-detail-gallery" aria-label="تصاویر پروژه">
        {images.map((image, index) => <figure key={image.src || index}>
          <img src={image.src} alt={image.title || `تصویر ${index + 1} از ${item.title}`} loading={index === 0 ? 'eager' : 'lazy'} />
          {image.title && <figcaption>{image.title}</figcaption>}
        </figure>)}
      </section>}

      <section className="portfolio-detail-section">
        <h2>درباره پروژه</h2>
        <p>{description}</p>
        {item.demoDescription && <p>{item.demoDescription}</p>}
      </section>

      {Array.isArray(item.demoData?.modules) && item.demoData.modules.length > 0 && <section className="portfolio-detail-section">
        <h2>قابلیت‌های قابل مشاهده در دمو</h2>
        <ul>{item.demoData.modules.map((feature) => <li key={feature}>{feature}</li>)}</ul>
        <p className="muted">موارد بالا قابلیت‌های نمایش‌داده‌شده در پیش‌نمایش هستند و لزوماً به معنی استقرار عملیاتی یا استفاده مشتری نیستند.</p>
      </section>}

      {item.stack?.length > 0 && <section className="portfolio-detail-section">
        <h2>فناوری‌های معرفی‌شده</h2>
        <ul className="portfolio-detail-stack">{item.stack.map((tech) => <li key={tech}>{tech}</li>)}</ul>
      </section>}

      <div className="portfolio-detail-actions">
        {item.liveUrl && item.liveUrl !== '#' && <a className="btn btn-primary" href={item.liveUrl} target="_blank" rel="noopener noreferrer">{item.liveLabel || 'مشاهده نسخه آنلاین'} ↗</a>}
        <Link className="btn btn-outline" to="/contact">درخواست مشاوره برای پروژه مشابه</Link>
        <Link className="btn btn-outline" to="/portfolio">بازگشت به همه نمونه‌کارها</Link>
      </div>

      {related.length > 0 && <section className="portfolio-related">
        <h2>نمونه‌کارهای مرتبط</h2>
        <div className="grid grid-3">{related.map((entry) => <Link className="card portfolio-related-card" key={entry.id} to={`/portfolio/${portfolioSlug(entry)}`}>
          {entry.images?.[0] && <img src={entry.images[0]} alt={entry.title} loading="lazy" />}
          <h3>{entry.title}</h3><p>{entry.summary}</p><span>مشاهده جزئیات ↗</span>
        </Link>)}</div>
      </section>}
    </div>
  </article>;
}
