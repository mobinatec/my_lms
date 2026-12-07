import React from 'react';
import ContactForm from '../components/ContactForm.jsx';
import { getSiteSettings } from '../api/client.js';

const externalUrl = (value, platform) => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  if (platform === 'telegram') return `https://t.me/${raw.replace(/^@/, '').replace(/^\/+/, '')}`;
  if (platform === 'instagram') return `https://instagram.com/${raw.replace(/^@/, '').replace(/^\/+/, '')}`;
  return `https://${raw}`;
};

export default function Contact() {
  const [settings,setSettings]=React.useState(null); React.useEffect(()=>{getSiteSettings().then(setSettings).catch(()=>{})},[]);
  const socials = [
    { key: 'telegram', label: 'تلگرام', value: settings?.telegram, href: externalUrl(settings?.telegram, 'telegram') },
    { key: 'instagram', label: 'اینستاگرام', value: settings?.instagram, href: externalUrl(settings?.instagram, 'instagram') },
    { key: 'website', label: 'وب‌سایت', value: settings?.website, href: externalUrl(settings?.website, 'website') },
  ].filter(item => item.value && item.href);

  return (
    <>
      <div className="page-header">
        <div className="container">
          <h1>{settings?.content?.contact?.title || 'تماس با کدسازان'}</h1>
          <p>{settings?.content?.contact?.description || 'برای شروع پروژه، درخواست مشاوره یا ثبت‌نام در دوره‌ها، فرم زیر را پر کنید یا مستقیم تماس بگیرید.'}</p>
        </div>
      </div>

      <section className="section">
        <div className="container contact-grid">
          <div>
            <div className="info-row">
              <div>
                <b>{settings?.content?.contact?.addressLabel || 'آدرس دفتر'}</b>
                <span>{settings?.content?.contact?.addressValue || 'تهران، خیابان کارگر شمالی، برج فناوری، طبقه ۶'}</span>
              </div>
            </div>
            <div className="info-row">
              <div>
                <b>{settings?.content?.contact?.phoneLabel || 'تلفن'}</b>
                <span>{settings?.content?.contact?.phoneValue || '021-88990011 | 0912-0000000'}</span>
              </div>
            </div>
            <div className="info-row">
              <div>
                <b>{settings?.content?.contact?.emailLabel || 'ایمیل'}</b>
                <span>{settings?.content?.contact?.emailValue || 'hello@codesazan.dev'}</span>
              </div>
            </div>
            <div className="info-row">
              <div>
                <b>{settings?.content?.contact?.hoursLabel || 'ساعات پاسخگویی'}</b>
                <span>{settings?.content?.contact?.hoursValue || 'شنبه تا چهارشنبه، ۹:۰۰ تا ۱۸:۰۰'}</span>
              </div>
            </div>
            {socials.length > 0 && (
              <div className="info-row">
                <div>
                  <b>شبکه‌های اجتماعی و راه‌های ارتباطی</b>
                  <div style={{display:'flex',flexWrap:'wrap',gap:10,marginTop:10}}>
                    {socials.map(item => (
                      <a key={item.key} className="btn btn-outline" href={item.href} target="_blank" rel="noopener noreferrer">
                        {item.label}
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <ContactForm />
        </div>
      </section>
    </>
  );
}
