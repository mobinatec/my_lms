import React from 'react';
import ContactForm from '../components/ContactForm.jsx';
import { getSiteSettings } from '../api/client.js';
import { normalizeSiteSettings } from '../utils/normalizeSiteSettings.js';

const DEFAULT_PHONE = '09334468024';
const phoneUrl = value => {
  const raw = String(value || DEFAULT_PHONE).trim();
  const normalized = raw.replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '');
  return normalized ? `tel:${normalized}` : '';
};

const externalUrl = (value, platform) => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  if (platform === 'telegram') return `https://t.me/${raw.replace(/^@/, '').replace(/^\/+/, '')}`;
  if (platform === 'instagram') return `https://instagram.com/${raw.replace(/^@/, '').replace(/^\/+/, '')}`;
  return `https://${raw}`;
};

export default function Contact() {
  const [settings, setSettings] = React.useState(null);
  React.useEffect(() => {
    getSiteSettings()
      .then(value => setSettings(normalizeSiteSettings(value)))
      .catch(() => setSettings(normalizeSiteSettings({})));
  }, []);

  const contact = settings?.content?.contact || {};
  const phone = contact.phoneValue || settings?.phone || DEFAULT_PHONE;
  const socials = [
    { key: 'telegram', label: 'تلگرام', value: settings?.telegram, href: externalUrl(settings?.telegram, 'telegram') },
    { key: 'instagram', label: 'اینستاگرام', value: settings?.instagram, href: externalUrl(settings?.instagram, 'instagram') },
    { key: 'website', label: 'وب‌سایت', value: settings?.website, href: externalUrl(settings?.website, 'website') },
  ].filter(item => item.value && item.href);

  return (
    <>
      <div className="page-header">
        <div className="container">
          <h1>{contact.title || 'تماس با شرکت مبینا فناوران'}</h1>
          <p>{contact.description || 'برای دریافت مشاوره، بررسی نیاز پروژه و همکاری در زمینه طراحی سایت و توسعه نرم‌افزار اختصاصی با مبینا فناوران در ارتباط باشید.'}</p>
        </div>
      </div>

      <section className="section">
        <div className="container contact-grid">
          <aside className="contact-intro">
            <span className="eyebrow"><span className="dot" /> {contact.introEyebrow || 'مبینا فناوران'}</span>
            <h2>{contact.introTitle || 'از ایده تا راهکار دیجیتال، همراه کسب‌وکار شما هستیم.'}</h2>
            <p className="contact-intro-lead">
              {contact.introDescription || 'مبینا فناوران در زمینه طراحی وب‌سایت و توسعه نرم‌افزارهای اختصاصی فعالیت می‌کند. نیاز کسب‌وکار شما را بررسی می‌کنیم و متناسب با آن، راهکاری کاربردی، قابل توسعه و متناسب با اهداف پروژه پیشنهاد می‌دهیم.'}
            </p>

            <div className="contact-focus-list">
              <div className="contact-focus-item">
                <span className="contact-focus-number">۰۱</span>
                <div><b>{contact.service1Title || 'طراحی وب‌سایت حرفه‌ای'}</b><p>{contact.service1Description || 'طراحی تجربه کاربری و پیاده‌سازی وب‌سایت متناسب با هویت و نیاز کسب‌وکار.'}</p></div>
              </div>
              <div className="contact-focus-item">
                <span className="contact-focus-number">۰۲</span>
                <div><b>{contact.service2Title || 'توسعه نرم‌افزار اختصاصی'}</b><p>{contact.service2Description || 'تحلیل، طراحی و ساخت سامانه‌ها و وب‌اپلیکیشن‌های متناسب با فرایندهای شما.'}</p></div>
              </div>
              <div className="contact-focus-item">
                <span className="contact-focus-number">۰۳</span>
                <div><b>{contact.service3Title || 'آموزش برنامه‌نویسی'}</b><p>{contact.service3Description || 'آموزش مهارت‌های برنامه‌نویسی به‌عنوان یکی از خدمات مکمل مجموعه.'}</p></div>
              </div>
            </div>

            <div className="contact-info-list">
              {contact.addressValue && <div className="info-row"><div><b>{contact.addressLabel || 'آدرس دفتر'}</b><span>{contact.addressValue}</span></div></div>}
              <div className="info-row"><div><b>{contact.phoneLabel || 'تلفن'}</b><a className="contact-action-link" href={phoneUrl(phone)} dir="ltr">{phone}</a></div></div>
              {contact.emailValue && <div className="info-row"><div><b>{contact.emailLabel || 'ایمیل'}</b><a className="contact-action-link" href={`mailto:${contact.emailValue}`}>{contact.emailValue}</a></div></div>}
              {contact.hoursValue && <div className="info-row"><div><b>{contact.hoursLabel || 'ساعات پاسخگویی'}</b><span>{contact.hoursValue}</span></div></div>}
            </div>

            {socials.length > 0 && (
              <div className="contact-socials">
                <b>راه‌های ارتباطی آنلاین</b>
                <div className="contact-social-links">
                  {socials.map(item => (
                    <a key={item.key} href={item.href} target="_blank" rel="noopener noreferrer">
                      <span>{item.key === 'telegram' ? '➤' : item.key === 'instagram' ? '◎' : '↗'}</span>{item.label}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </aside>

          <div className="contact-form-column">
            <div className="contact-form-heading">
              <h2>{contact.formTitle || 'درباره پروژه‌تان با ما صحبت کنید'}</h2>
              <p>{contact.formDescription || 'فرم زیر را تکمیل کنید تا درخواست شما بررسی شود.'}</p>
            </div>
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
