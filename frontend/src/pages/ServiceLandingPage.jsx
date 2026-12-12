import React,{useEffect,useState} from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { getServiceLandingPage, serviceLandingPages } from './serviceLandingData.js';
import { getPublicCmsPage } from '../api/client.js';

function ActionLink({to,className,children}) { const external=/^https:\/\//i.test(String(to||'')); return external ? <a href={to} className={className} target="_blank" rel="noopener noreferrer">{children}</a> : <Link to={to||'/contact'} className={className}>{children}</Link>; }
function leadUrl(to,page){const target=String(to||'/contact');if(/^https:\/\//i.test(target))return target;const current=new URLSearchParams(window.location.search);const params=new URLSearchParams({source:'service_landing',landing_page:'/services/'+page.slug,service:page.eyebrow||page.title||'درخواست مشاوره'});['utm_source','utm_medium','utm_campaign'].forEach(key=>{const value=current.get(key);if(value)params.set(key,value)});return target+(target.includes('?')?'&':'?')+params.toString();}

export default function ServiceLandingPage() {
  const { slug } = useParams();
  const fallbackPage = getServiceLandingPage(slug);
  const [cmsPage,setCmsPage] = useState(null);
  const [loaded,setLoaded] = useState(false);
  useEffect(()=>{let active=true;setLoaded(false);getPublicCmsPage(slug).then(value=>{if(active)setCmsPage(value)}).catch(()=>{if(active)setCmsPage(null)}).finally(()=>{if(active)setLoaded(true)});return()=>{active=false}},[slug]);
  const page = cmsPage && cmsPage.published!==false ? {...(fallbackPage||{}),...cmsPage} : fallbackPage;
  if (!page && !loaded) return <section className="section"><div className="container">در حال بارگذاری صفحه...</div></section>;
  if (!page || (loaded && cmsPage && (cmsPage.published===false || cmsPage.status==='draft'))) return <Navigate to="/404" replace />;

  return (
    <>
      <section className="service-landing-hero">
        <div className="container">
          <nav className="service-breadcrumb" aria-label="مسیر صفحه">
            <Link to="/">خانه</Link><span aria-hidden="true">/</span><Link to="/services">خدمات</Link><span aria-hidden="true">/</span><span>{page.eyebrow}</span>
          </nav>
          <div className="service-hero-content">
            <div className="service-hero-copy">
              <span className="page-kicker">{page.heroEyebrow||page.eyebrow}</span>
              <h1>{page.title}</h1>
              <p>{page.description}</p>
              <div className="service-hero-actions">
                <ActionLink to={leadUrl(page.heroPrimaryUrl||'/contact',page)} className="btn btn-primary">{page.heroPrimaryLabel||'درخواست مشاوره پروژه'}</ActionLink>
                <Link to="/portfolio" className="btn btn-outline">مشاهده نمونه‌کارها</Link>
              </div>
            </div>
            <div className="service-hero-visual" aria-hidden="true">{page.heroImage&&<img className="service-hero-image" src={page.heroImage} alt="" loading="lazy"/>}
              <div className="service-visual-orbit orbit-one"></div>
              <div className="service-visual-orbit orbit-two"></div>
              <div className="service-visual-core"><span>&lt;/&gt;</span><small>IDEA → PRODUCT</small></div>
              <div className="service-visual-chip chip-one">تحلیل نیاز</div>
              <div className="service-visual-chip chip-two">طراحی و توسعه</div>
              <div className="service-visual-chip chip-three">تحویل و پشتیبانی</div>
            </div>
          </div>
          <div className="service-trust-row">{(page.trustPoints||[]).map((item)=><span key={item}>{item}</span>)}</div>
        </div>
      </section>

      <section className="section">
        <div className="container service-intro-grid">
          <div><span className="page-kicker">{page.introEyebrow||"راهکار مبینا فناوران"}</span><h2>{page.introTitle||"از شناخت مسئله تا راهکار قابل استفاده"}</h2></div>
          <p>{page.intro}</p>
        </div>
        <div className="container"><h2 className="service-subsection-title">{page.benefitsTitle||"مزیت‌های این راهکار"}</h2></div>
        <div className="container service-benefit-grid">
          {(page.benefits||[]).map(([title, description], index) => (
            <article className="service-benefit-card" key={title}>
              <span className="service-benefit-number">۰{index + 1}</span><h3>{title}</h3><p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section section-alt">
        <div className="container service-scope-grid">
          <div><span className="page-kicker">{page.deliverablesEyebrow||"دامنه خدمات"}</span><h2>{page.deliverablesTitle||"در این مسیر چه چیزهایی دریافت می‌کنید؟"}</h2><p>{page.deliverablesDescription||"محدوده نهایی کار پس از گفت‌وگو و بررسی نیازهای پروژه مشخص می‌شود."}</p></div>
          <ul className="service-deliverables">{(page.deliverables||[]).map((item) => <li key={item}><span aria-hidden="true">✓</span>{item}</li>)}</ul>
        </div>
      </section>

      <section className="section">
        <div className="container"><div className="section-head center"><span className="page-kicker">{page.processEyebrow||"فرایند همکاری"}</span><h2>{page.processTitle||"چهار گام شفاف برای اجرای پروژه"}</h2><p>{page.processDescription||"در هر مرحله، خروجی و گام بعدی با شما هماهنگ می‌شود."}</p></div>
          <div className="service-process-grid">{(page.process||[]).map(([title, description], index) => <article className="service-process-card" key={title}><span>۰{index + 1}</span><h3>{title}</h3><p>{description}</p></article>)}</div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container service-faq-wrap"><div className="section-head"><span className="page-kicker">{page.faqEyebrow||"پرسش‌های متداول"}</span><h2>{page.faqTitle||"پیش از شروع چه چیزهایی بدانید؟"}</h2></div>
          <div className="service-faq-list">{(page.faqs||[]).map(([question, answer]) => <details className="service-faq" key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
        </div>
      </section>

      <section className="section">
        <div className="container service-related-wrap"><div><span className="page-kicker">{page.relatedEyebrow||"خدمات مرتبط"}</span><h2>{page.relatedTitle||"راهکارهای دیگر مبینا فناوران"}</h2></div><div className="service-related-links">{(page.related||[]).map((item) => <ActionLink key={item.to} to={item.to}>{item.label}<span aria-hidden="true">←</span></ActionLink>)}</div></div>
      </section>

      <section className="service-landing-cta"><div className="container"><span className="page-kicker">{page.ctaEyebrow||"شروع یک همکاری"}</span><h2>{page.ctaTitle||"برای پروژه‌تان راهکار مناسب را پیدا کنیم"}</h2><p>{page.ctaDescription||"نیاز و هدف کسب‌وکارتان را با ما مطرح کنید تا پس از بررسی اولیه، مسیر اجرا و برآورد متناسب با پروژه پیشنهاد شود."}</p><ActionLink to={leadUrl(page.ctaUrl||"/contact",page)} className="btn btn-primary">{page.ctaButton||"گفت‌وگو درباره پروژه"}</ActionLink></div></section>

      <section className="service-all-links"><div className="container"><h2>خدمات تخصصی</h2><div>{serviceLandingPages.filter((item) => item.slug !== page.slug).map((item) => <Link key={item.slug} to={`/services/${item.slug}`}>{item.eyebrow}</Link>)}</div></div></section>
    </>
  );
}
