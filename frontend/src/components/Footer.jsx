import React from 'react';
import { Link } from 'react-router-dom';import {useEffect,useState} from 'react';import {getSiteSettings} from '../api/client.js';
import {normalizeSiteSettings} from '../utils/normalizeSiteSettings.js';

const DEFAULT_PHONE = '09334468024';
const phoneHref = value => `tel:${String(value || DEFAULT_PHONE).replace(/[^\d+]/g, '')}`;

export default function Footer() {
  const [s,setS]=useState(null);useEffect(()=>{getSiteSettings().then((value) => setS(normalizeSiteSettings(value))).catch(()=>{})},[]);
  const phone = s?.phone || DEFAULT_PHONE;
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="brand">
              {s?.logo?<img src={s.logo} alt="مبینا فناوران" className="site-logo"/>:<span className="brace">&lt;/&gt;</span>}
              {'مبینا فناوران'}
            </div>
            <p>{s?.tagline||'طراحی وب‌سایت و توسعه نرم‌افزارهای اختصاصی؛ همراه با مشاوره فنی و آموزش برنامه‌نویسی.'}</p>
          </div>
          <div className="footer-col">
            <h4>{s?.content?.footer?.servicesTitle||'خدمات'}</h4>
            <ul>
              <li><Link to="/services/website-design">طراحی سایت حرفه‌ای</Link></li>
              <li><Link to="/services/custom-software">نرم‌افزار اختصاصی</Link></li>
              <li><Link to="/services/ecommerce-design">فروشگاه اینترنتی</Link></li>
              <li><Link to="/services/business-automation">اتوماسیون کسب‌وکار</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h4>{s?.content?.footer?.companyTitle||'شرکت'}</h4>
            <ul>
              <li><Link to="/about">{s?.content?.footer?.companyAbout||'درباره ما'}</Link></li>
              <li><Link to="/portfolio">{s?.content?.footer?.companyPortfolio||'نمونه‌کارها'}</Link></li>
              <li><Link to="/blog">{s?.content?.footer?.companyBlog||'وبلاگ'}</Link></li>
            </ul>
          </div>
          <div className="footer-contact-layout">
            <div className="footer-col">
              <h4>{s?.content?.footer?.contactTitle||'ارتباط'}</h4>
              <ul>
                <li><Link to="/contact">{s?.content?.footer?.contactLink||'تماس با ما'}</Link></li><li><a href={phoneHref(phone)} dir="ltr">{phone}</a></li>{s?.email && <li><a href={`mailto:${s.email}`}>{s.email}</a></li>}
                <li><Link to="/courses">{s?.content?.footer?.coursesLink||'دوره‌های آموزشی'}</Link></li>
              </ul>
            </div>
            <div className="footer-trust-seal">
              <a referrerPolicy="origin" target="_blank" href="https://trustseal.enamad.ir/?id=9241640&Code=pCfJBphTb1sNviqcH1uRzYpHBGID36fl">
                <img referrerPolicy="origin" src="https://trustseal.enamad.ir/logo.aspx?id=9241640&Code=pCfJBphTb1sNviqcH1uRzYpHBGID36fl" alt="" style={{cursor:"pointer"}} code="pCfJBphTb1sNviqcH1uRzYpHBGID36fl" />
              </a>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span>{s?.content?.footer?.copyright||'© مبینا فناوران — تمامی حقوق محفوظ است'}</span>
          <span>{s?.content?.footer?.tech||'Built with React · Node.js · Docker'}</span>
        </div>
      </div>
    </footer>
  );
}
