import React from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { getServiceLandingPage, serviceLandingPages } from './serviceLandingData.js';

export default function ServiceLandingPage() {
  const { slug } = useParams();
  const page = getServiceLandingPage(slug);

  if (!page) return <Navigate to="/404" replace />;

  return (
    <>
      <section className="service-landing-hero">
        <div className="container">
          <nav className="service-breadcrumb" aria-label="مسیر صفحه">
            <Link to="/">خانه</Link><span aria-hidden="true">/</span><Link to="/services">خدمات</Link><span aria-hidden="true">/</span><span>{page.eyebrow}</span>
          </nav>
          <div className="service-hero-content">
            <div className="service-hero-copy">
              <span className="page-kicker">{page.eyebrow}</span>
              <h1>{page.title}</h1>
              <p>{page.description}</p>
              <div className="service-hero-actions">
                <Link to="/contact" className="btn btn-primary">درخواست مشاوره پروژه</Link>
                <Link to="/portfolio" className="btn btn-outline">مشاهده نمونه‌کارها</Link>
              </div>
            </div>
            <div className="service-hero-visual" aria-hidden="true">
              <div className="service-visual-orbit orbit-one"></div>
              <div className="service-visual-orbit orbit-two"></div>
              <div className="service-visual-core"><span>&lt;/&gt;</span><small>IDEA → PRODUCT</small></div>
              <div className="service-visual-chip chip-one">تحلیل نیاز</div>
              <div className="service-visual-chip chip-two">طراحی و توسعه</div>
              <div className="service-visual-chip chip-three">تحویل و پشتیبانی</div>
            </div>
          </div>
          <div className="service-trust-row"><span>راهکار متناسب با نیاز واقعی</span><span>طراحی واکنش‌گرا</span><span>معماری قابل توسعه</span></div>
        </div>
      </section>

      <section className="section">
        <div className="container service-intro-grid">
          <div><span className="page-kicker">راهکار مبینا فناوران</span><h2>از شناخت مسئله تا راهکار قابل استفاده</h2></div>
          <p>{page.intro}</p>
        </div>
        <div className="container service-benefit-grid">
          {page.benefits.map(([title, description], index) => (
            <article className="service-benefit-card" key={title}>
              <span className="service-benefit-number">۰{index + 1}</span><h3>{title}</h3><p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section section-alt">
        <div className="container service-scope-grid">
          <div><span className="page-kicker">دامنه خدمات</span><h2>در این مسیر چه چیزهایی دریافت می‌کنید؟</h2><p>محدوده نهایی کار پس از گفت‌وگو و بررسی نیازهای پروژه مشخص می‌شود.</p></div>
          <ul className="service-deliverables">{page.deliverables.map((item) => <li key={item}><span aria-hidden="true">✓</span>{item}</li>)}</ul>
        </div>
      </section>

      <section className="section">
        <div className="container"><div className="section-head center"><span className="page-kicker">فرایند همکاری</span><h2>چهار گام شفاف برای اجرای پروژه</h2><p>در هر مرحله، خروجی و گام بعدی با شما هماهنگ می‌شود.</p></div>
          <div className="service-process-grid">{page.process.map(([title, description], index) => <article className="service-process-card" key={title}><span>۰{index + 1}</span><h3>{title}</h3><p>{description}</p></article>)}</div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container service-faq-wrap"><div className="section-head"><span className="page-kicker">پرسش‌های متداول</span><h2>پیش از شروع چه چیزهایی بدانید؟</h2></div>
          <div className="service-faq-list">{page.faqs.map(([question, answer]) => <details className="service-faq" key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
        </div>
      </section>

      <section className="section">
        <div className="container service-related-wrap"><div><span className="page-kicker">خدمات مرتبط</span><h2>راهکارهای دیگر مبینا فناوران</h2></div><div className="service-related-links">{page.related.map((item) => <Link key={item.to} to={item.to}>{item.label}<span aria-hidden="true">←</span></Link>)}</div></div>
      </section>

      <section className="service-landing-cta"><div className="container"><span className="page-kicker">شروع یک همکاری</span><h2>برای پروژه‌تان راهکار مناسب را پیدا کنیم</h2><p>نیاز و هدف کسب‌وکارتان را با ما مطرح کنید تا پس از بررسی اولیه، مسیر اجرا و برآورد متناسب با پروژه پیشنهاد شود.</p><Link to="/contact" className="btn btn-primary">گفت‌وگو درباره پروژه</Link></div></section>

      <section className="service-all-links"><div className="container"><h2>خدمات تخصصی</h2><div>{serviceLandingPages.filter((item) => item.slug !== page.slug).map((item) => <Link key={item.slug} to={`/services/${item.slug}`}>{item.eyebrow}</Link>)}</div></div></section>
    </>
  );
}
