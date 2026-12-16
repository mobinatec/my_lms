import React, { useEffect, useState } from 'react';
import { normalizeSiteSettings } from '../utils/normalizeSiteSettings.js';
import { Link } from 'react-router-dom';
import SectionHead from '../components/SectionHead.jsx';
import Pagination from '../components/Pagination.jsx';
import { getServices,getSiteSettings } from '../api/client.js';

export default function Services() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true); const [settings,setSettings]=useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(9);
  const pageItems = services.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    getSiteSettings().then((value) => setSettings(normalizeSiteSettings(value))).catch(()=>{});
    getServices().then((data) => { setServices(data); setPage(1); }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <>
      <div className="page-header">
        <div className="container">
          <h1>{settings?.content?.services?.title || 'خدمات طراحی سایت و برنامه‌نویسی'}</h1>
          <p>{settings?.content?.services?.description || 'مبینا فناوران خدمات طراحی وب‌سایت، توسعه نرم‌افزار اختصاصی و وب‌اپلیکیشن را متناسب با نیاز کسب‌وکارها ارائه می‌کند. آموزش برنامه‌نویسی نیز به‌عنوان خدمت مکمل در دسترس است.'}</p>
        </div>
      </div>

      <section className="section">
        <div className="container">
          {loading ? (
            <p className="state-msg">در حال بارگذاری خدمات...</p>
          ) : (
            <div className="grid grid-3">
              {pageItems.map((s) => (
                <div key={s.id} className="card service-card">
                  <div className="icon-wrap">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M8 9l-4 4 4 4M16 9l4 4-4 4M13 5l-2 16" /></svg>
                  </div>
                  <h3>{s.title}</h3>
                  <p>{s.description}</p>
                </div>
              ))}
            </div>
          )}
          {!loading && <Pagination page={page} pageSize={pageSize} totalItems={services.length} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />}
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <SectionHead eyebrow="صفحات تخصصی خدمات" title="راهکار مناسب نیاز کسب‌وکار شما" description="برای آشنایی دقیق‌تر با هر خدمت، جزئیات صفحات تخصصی را ببینید." />
          <div className="grid grid-2">
            {[
              { to: '/services/website-design', title: 'طراحی سایت حرفه‌ای', text: 'وب‌سایت شرکتی و خدماتی با طراحی اختصاصی و تجربه کاربری واکنش‌گرا.' },
              { to: '/services/custom-software', title: 'توسعه نرم‌افزار اختصاصی', text: 'وب‌اپلیکیشن و سامانه‌های نرم‌افزاری متناسب با فرایندهای کسب‌وکار.' },
              { to: '/services/ecommerce-design', title: 'طراحی فروشگاه اینترنتی', text: 'فروشگاه آنلاین با مدیریت محصول، سفارش و مسیر خرید ساده.' },
              { to: '/services/business-automation', title: 'اتوماسیون و سامانه مدیریتی', text: 'سامان‌دهی گردش کار، درخواست‌ها، نقش‌ها و گزارش‌های سازمانی.' },
            ].map((item) => (
              <article className="card service-card" key={item.to}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
                <Link to={item.to} className="btn btn-ghost" style={{ marginTop: 18 }}>جزئیات این خدمت ←</Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div className="container">
          <SectionHead title="نمی‌دانید کدام خدمت را نیاز دارید؟" description="در یک جلسه مشاوره کوتاه، مسیر مناسب پروژه شما را با هم مشخص می‌کنیم." center />
          <Link to="/contact" className="btn btn-primary">{settings?.content?.services?.ctaButton || 'رزرو مشاوره رایگان'}</Link>
        </div>
      </section>
    </>
  );
}
