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
  const [settings,setSettings]=React.useState(null); React.useEffect(()=>{getSiteSettings().then((value) => setSettings(normalizeSiteSettings(value))).catch(()=>{})},[]);
  const socials = [
    { key: 'telegram', label: 'تلگرام', value: settings?.telegram, href: externalUrl(settings?.telegram, 'telegram') },
    { key: 'instagram', label: 'اینستاگرام', value: settings?.instagram, href: externalUrl(settings?.instagram, 'instagram') },
    { key: 'website', label: 'وب‌سایت', value: settings?.website, href: externalUrl(settings?.website, 'website') },
  ].filter(item => item.value && item.href);

  return (
    <>
      <div className="page-header">
        <div className="container">
          <h1>{settings?.content?.contact?.title || 'تماس با شرکت مبینا فناوران'}</h1>
          <p>{settings?.content?.contact?.description || 'برای دریافت مشاوره، بررسی نیاز پروژه و همکاری در زمینه طراحی سایت و توسعه نرم‌افزار اختصاصی با مبینا فناوران در ارتباط باشید.'}</p>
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
                  <div style={{display:'flex',flexWrap:'wrap',gap:12,marginTop:12}}>
                    {socials.map(item => {
                      const displayValueBase = String(item.value).trim()
                        .replace('https://', '').replace('http://', '')
                        .replace('t.me/', '@').replace('instagram.com/', '@');
                      const displayValue = displayValueBase.endsWith('/') ? displayValueBase.slice(0, -1) : displayValueBase;
                      return (
                        <a
                          key={item.key}
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`ارتباط از طریق ${item.label}`}
                          style={{
                            display:'inline-flex',alignItems:'center',gap:10,padding:'9px 14px',
                            border:'1px solid var(--line)',borderRadius:14,background:'var(--surface)',
                            color:'var(--text)',textDecoration:'none',transition:'transform .2s ease, border-color .2s ease',
                            boxShadow:'0 6px 18px rgba(0,0,0,.06)'
                          }}
                        >
                          <span style={{
                            width:38,height:38,display:'grid',placeItems:'center',borderRadius:12,
                            background:item.key === 'telegram' ? 'rgba(36,161,222,.13)' : 'color-mix(in srgb,var(--cyan) 12%,transparent)',
                            color:item.key === 'telegram' ? '#24A1DE' : 'var(--cyan)',flex:'0 0 38px'
                          }}>
                            {item.key === 'telegram' ? (
                              <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true">
                                <path d="M21.7 4.35 18.5 19.4c-.24 1.06-.87 1.32-1.76.82l-4.86-3.58-2.35 2.26c-.26.26-.48.48-.98.48l.35-4.94 8.99-8.12c.39-.35-.08-.55-.6-.2L6.18 13.2l-4.78-1.5c-1.04-.33-1.06-1.04.22-1.55L20.3 2.9c.87-.32 1.63.21 1.4 1.45Z"/>
                              </svg>
                            ) : item.key === 'instagram' ? '◎' : '↗'}
                          </span>
                          <span style={{display:'grid',gap:2,textAlign:'right'}}>
                            <small style={{fontSize:'.72rem',color:'var(--muted)',lineHeight:1.4}}>{item.label}</small>
                            <b dir="ltr" style={{fontSize:'.84rem',fontWeight:700,lineHeight:1.5}}>{displayValue}</b>
                          </span>
                        </a>
                      );
                    })}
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
