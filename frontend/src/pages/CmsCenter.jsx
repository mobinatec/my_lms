import React,{useEffect,useMemo,useState} from 'react';
import { serviceLandingPages } from './serviceLandingData.js';
import { getAdminCmsPages,saveAdminCmsPage,disableAdminCmsPage,uploadAdminFile } from '../api/client.js';

const defaults=serviceLandingPages.map((p,index)=>({
  ...p,id:p.slug,status:'published',published:true,order:index+1,
  heroEyebrow:p.eyebrow,introEyebrow:'راهکار مبینا فناوران',introTitle:'از شناخت مسئله تا راهکار قابل استفاده',
  benefitsTitle:'مزیت‌های این راهکار',deliverablesEyebrow:'دامنه خدمات',deliverablesTitle:'در این مسیر چه چیزهایی دریافت می‌کنید؟',deliverablesDescription:'محدوده نهایی کار پس از گفت‌وگو و بررسی نیازهای پروژه مشخص می‌شود.',
  processEyebrow:'فرایند همکاری',processTitle:'چهار گام شفاف برای اجرای پروژه',processDescription:'در هر مرحله، خروجی و گام بعدی با شما هماهنگ می‌شود.',
  faqEyebrow:'پرسش‌های متداول',faqTitle:'پیش از شروع چه چیزهایی بدانید؟',
  relatedEyebrow:'خدمات مرتبط',relatedTitle:'راهکارهای دیگر مبینا فناوران',
  ctaEyebrow:'شروع یک همکاری',ctaTitle:'برای پروژه‌تان راهکار مناسب را پیدا کنیم',
  ctaDescription:'نیاز و هدف کسب‌وکارتان را با ما مطرح کنید تا پس از بررسی اولیه، مسیر اجرا و برآورد متناسب با پروژه پیشنهاد شود.',
  ctaButton:'گفت‌وگو درباره پروژه',ctaUrl:'/contact',
  trustPoints:['راهکار متناسب با نیاز واقعی','طراحی واکنش‌گرا','معماری قابل توسعه'],
  focusKeyword:'',ogImage:'',heroImage:'',canonicalPath:'/services/'+p.slug,robots:'index, follow'
}));
const moduleGroups=[
 {title:'مدیریت محتوا',items:[['صفحات خدمات','services','مدیریت خدمات فعلی و معرفی خدمات'],['نمونه‌کارها','portfolio','پروژه‌ها، تصاویر و لینک نمونه‌کار'],['وبلاگ','blog','مقالات، دسته‌بندی و محتوای آموزشی'],['تیم و رزومه','team','اعضای تیم و اطلاعات معرفی']]},
 {title:'مدیریت سامانه',items:[['تنظیمات سایت','siteSettings','هویت بصری، اطلاعات تماس و محتوای عمومی'],['دوره‌ها و آموزش','courses','دوره‌ها، جلسات و محتوای آموزشی'],['رسانه و ویدئو','media','فایل‌ها و پردازش رسانه'],['منوها و صفحات','cms','مدیریت صفحات اختصاصی و مسیرهای سایت']]},
 {title:'عملیات و ارتباط با مشتری',items:[['CRM مشتریان','crm','مخاطبان، پیگیری‌ها و فعالیت‌ها'],['تیکت‌ها','tickets','درخواست‌های پشتیبانی'],['قراردادها','contracts','قراردادهای مشتریان'],['پیام و اعلان','communication','مرکز ارتباطات و اعلان‌ها']]},
 {title:'مدیریت و امنیت',items:[['کاربران','users','حساب‌ها و وضعیت کاربران'],['نقش‌ها و دسترسی‌ها','roles','کنترل دسترسی مدیران و کارکنان'],['گزارش‌ها','analytics','آمار و گزارش‌های سامانه'],['سوابق فعالیت','audit','ردیابی تغییرات و عملیات مدیریتی']]}
];
const fields=[
 ['محتوا','slug','نشانی انگلیسی صفحه'],['محتوا','eyebrow','برچسب بالای صفحه'],['محتوا','heroEyebrow','برچسب تیتر اصلی'],['محتوا','title','عنوان اصلی H1'],['محتوا','description','توضیح کوتاه صفحه'],['محتوا','introEyebrow','برچسب بخش معرفی'],['محتوا','introTitle','عنوان بخش معرفی'],['محتوا','intro','متن کامل معرفی'],
 ['محتوا','benefitsTitle','عنوان مزیت‌ها'],['محتوا','deliverablesEyebrow','برچسب دامنه خدمات'],['محتوا','deliverablesTitle','عنوان دامنه خدمات'],['محتوا','deliverablesDescription','توضیح دامنه خدمات'],['محتوا','processEyebrow','برچسب فرایند'],['محتوا','processTitle','عنوان فرایند'],['محتوا','processDescription','توضیح فرایند'],['محتوا','faqEyebrow','برچسب پرسش‌ها'],['محتوا','faqTitle','عنوان پرسش‌ها'],['محتوا','relatedEyebrow','برچسب خدمات مرتبط'],['محتوا','relatedTitle','عنوان خدمات مرتبط'],
 ['فراخوان اقدام','ctaEyebrow','برچسب فراخوان'],['فراخوان اقدام','ctaTitle','عنوان فراخوان'],['فراخوان اقدام','ctaDescription','متن فراخوان'],['فراخوان اقدام','ctaButton','متن دکمه'],['فراخوان اقدام','ctaUrl','آدرس مقصد دکمه'],
 ['سئو','seoTitle','عنوان سئو (Title)'],['سئو','seoDescription','توضیحات متا (Meta Description)'],['سئو','focusKeyword','عبارت کلیدی هدف'],['سئو','canonicalPath','مسیر Canonical'],['سئو','robots','دستور Robots'],['تصویر','heroImage','تصویر اصلی صفحه'],['تصویر','ogImage','تصویر شبکه‌های اجتماعی']
];
const arrayFields=[['مزیت‌ها','benefits','آرایه JSON از عنوان و توضیح هر مزیت'],['موارد تحویلی','deliverables','آرایه JSON از موارد تحویلی'],['مراحل اجرا','process','آرایه JSON از جفت عنوان و توضیح'],['پرسش‌های متداول','faqs','آرایه JSON از جفت پرسش و پاسخ'],['لینک‌های مرتبط','related','آرایه JSON از label و to'],['نقاط اعتماد','trustPoints','آرایه JSON از متن‌ها']];
const clone=x=>JSON.parse(JSON.stringify(x));
export default function CmsCenter({onOpen}) {
 const [savedPages,setSavedPages]=useState([]),[loading,setLoading]=useState(true),[editing,setEditing]=useState(null),[arrayText,setArrayText]=useState({}),[error,setError]=useState(''),[notice,setNotice]=useState(''),[saving,setSaving]=useState(false);
 const reload=async()=>{setLoading(true);try{const r=await getAdminCmsPages();setSavedPages(Array.isArray(r?.data)?r.data:[]);setError('')}catch(e){setError(e?.response?.data?.message||'دریافت صفحات CMS ناموفق بود')}finally{setLoading(false)}};
 useEffect(()=>{reload()},[]);
 const pages=useMemo(()=>{const base=defaults.map(d=>{const s=savedPages.find(x=>x.slug===d.slug||x.id===d.slug);return s?{...d,...s}:d});const extras=savedPages.filter(x=>!defaults.some(d=>d.slug===x.slug||d.slug===x.id));return [...base,...extras]},[savedPages]);
 const startEdit=p=>{setEditing({...clone(p),originalSlug:p.slug});const a={};for(const [key] of arrayFields)a[key]=JSON.stringify(p[key]||[],null,2);setArrayText(a);setError('');setNotice('')};
 const update=(key,value)=>setEditing(v=>({...v,[key]:value}));
 const save=async e=>{e.preventDefault();if(!editing)return;setSaving(true);setError('');setNotice('');try{
   const arrays={};for(const [key] of arrayFields){try{const parsed=JSON.parse(arrayText[key]||'[]');if(!Array.isArray(parsed))throw new Error();arrays[key]=parsed}catch{throw new Error('ساختار JSON بخش «'+key+'» معتبر نیست؛ لطفاً قالب آرایه را اصلاح کنید.')}}
   const slug=String(editing.slug||'').trim().toLowerCase();if(!/^[a-z0-9-]{2,100}$/.test(slug))throw new Error('شناسه انگلیسی صفحه باید فقط شامل حروف کوچک، عدد و خط تیره باشد.');
   const {originalSlug,...editable}=editing;const payload={...editable,...arrays,slug,id:slug,published:!!editing.published,status:editing.published?'published':'draft',updatedAt:new Date().toISOString()};
   const r=await saveAdminCmsPage(originalSlug||slug,payload);if(r?.data?.success===false)throw new Error(r.data.message||'ذخیره انجام نشد');
   setNotice('تغییرات ذخیره شد. وضعیت صفحه: '+(payload.published?'منتشرشده':'پیش‌نویس')+'.');setEditing(null);await reload();
 }catch(e){setError(e.message||e?.response?.data?.message||'ذخیره صفحه ناموفق بود')}finally{setSaving(false)}};
 const disable=async p=>{if(!window.confirm('این صفحه از انتشار خارج شود؟ اطلاعات آن حذف نمی‌شود.'))return;try{await disableAdminCmsPage(p.slug);await reload();setNotice('صفحه به حالت پیش‌نویس منتقل شد.')}catch(e){setError(e?.response?.data?.message||'تغییر وضعیت صفحه ناموفق بود')}};
 return <div className="cms-center">
  <div className="cms-intro"><div><span className="eyebrow">CONTENT MANAGEMENT SYSTEM</span><h2>مرکز مدیریت محتوای مبینا فناوران</h2><p>مدیریت صفحات، محتوا، سئو و دسترسی یکپارچه به بخش‌های مدیریتی سایت.</p></div><div className="cms-summary"><b>{pages.length.toLocaleString('fa-IR')}</b><span>صفحه خدمات</span><b>{pages.filter(p=>p.published).length.toLocaleString('fa-IR')}</b><span>صفحه منتشرشده</span></div></div>
  {notice&&<div className="cms-notice" role="status">{notice}</div>}{error&&<div className="cms-error" role="alert">{error}</div>}
  {editing?<form className="cms-editor" onSubmit={save}>
    <div className="cms-editor-head"><div><span className="eyebrow">PAGE BUILDER · {editing.slug}</span><h3>ویرایش کامل لندینگ‌پیج</h3><p>تغییرات پس از ذخیره و انتشار در صفحه عمومی اعمال می‌شوند.</p></div><button type="button" className="btn btn-outline" onClick={()=>setEditing(null)}>بازگشت به فهرست</button></div>
    <div className="cms-publish-row"><label className="cms-toggle"><input type="checkbox" checked={!!editing.published} onChange={e=>update('published',e.target.checked)}/><span>انتشار صفحه</span></label><label>ترتیب نمایش<input type="number" min="0" value={editing.order??0} onChange={e=>update('order',Number(e.target.value))}/></label></div>
    <section className="cms-field-section"><h4>محتوا و ساختار صفحه</h4><div className="cms-field-grid">{fields.filter(x=>x[0]==='محتوا').map(([group,key,label])=><label className="cms-field" key={key}><span>{label}</span>{['description','intro','deliverablesDescription','processDescription'].includes(key)?<textarea rows="3" value={editing[key]||''} onChange={e=>update(key,e.target.value)}/>:<input value={editing[key]||''} onChange={e=>update(key,e.target.value)}/>}</label>)}</div></section>
    <section className="cms-field-section"><h4>فراخوان اقدام و تبدیل</h4><div className="cms-field-grid">{fields.filter(x=>x[0]==='فراخوان اقدام').map(([group,key,label])=><label className="cms-field" key={key}><span>{label}</span>{key==='ctaDescription'?<textarea rows="3" value={editing[key]||''} onChange={e=>update(key,e.target.value)}/>:<input value={editing[key]||''} onChange={e=>update(key,e.target.value)}/>}</label>)}</div></section>
    <section className="cms-field-section"><h4>تصاویر صفحه</h4><div className="cms-field-grid">{fields.filter(x=>x[0]==='تصویر').map(([group,key,label])=><label className="cms-field" key={key}><span>{label}</span><input value={editing[key]||''} onChange={e=>update(key,e.target.value)} placeholder="آدرس فایل یا تصویر بارگذاری‌شده"/><input type="file" accept="image/*" onChange={async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;try{const result=await uploadAdminFile(file);update(key,result.data.url)}catch(err){setError(err?.response?.data?.message||'آپلود تصویر ناموفق بود')}}}/></label>)}</div></section>
    <section className="cms-field-section"><h4>تنظیمات سئو</h4><div className="cms-field-grid">{fields.filter(x=>x[0]==='سئو').map(([group,key,label])=><label className="cms-field" key={key}><span>{label}</span>{key==='seoDescription'?<textarea rows="3" value={editing[key]||''} onChange={e=>update(key,e.target.value)}/>:<input value={editing[key]||''} onChange={e=>update(key,e.target.value)}/>}</label>)}</div></section>
    <section className="cms-field-section"><h4>بخش‌های تکرارشونده و فهرست‌ها</h4><p>برای حفظ ساختار دقیق، این بخش‌ها با آرایه JSON قابل ویرایش هستند. راهنمای ساختار در توضیح هر فیلد آمده است.</p><div className="cms-json-grid">{arrayFields.map(([key,label,help])=><label className="cms-field" key={key}><span>{label}</span><small>{help}</small><textarea dir="ltr" spellCheck="false" rows="7" value={arrayText[key]||'[]'} onChange={e=>setArrayText(v=>({...v,[key]:e.target.value}))}/></label>)}</div></section>
    <div className="cms-editor-actions"><button className="btn btn-primary" disabled={saving}>{saving?'در حال ذخیره...':'ذخیره تغییرات'}</button><button type="button" className="btn btn-outline" onClick={()=>setEditing(null)}>انصراف</button></div>
  </form>:<>
   <section className="cms-pages-section"><div className="cms-section-head"><div><h3>لندینگ‌پیج‌ها</h3><p>محتوای هر صفحه، تنظیمات سئو و وضعیت انتشار را مدیریت کنید.</p></div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button className="btn btn-primary" onClick={()=>startEdit({...clone(defaults[0]),slug:"new-service",id:"new-service",originalSlug:"new-service",title:"عنوان خدمت جدید",eyebrow:"خدمت جدید",seoTitle:"",seoDescription:"",published:false,status:"draft"})}>افزودن لندینگ جدید</button><button className="btn btn-outline" onClick={reload} disabled={loading}>به‌روزرسانی فهرست</button></div></div>
    {loading?<p>در حال دریافت صفحات...</p>:<div className="cms-page-grid">{pages.sort((a,b)=>(a.order||0)-(b.order||0)).map(p=><article className="cms-page-card" key={p.slug}><div className="cms-page-card-top"><span className="cms-page-slug">{p.slug}</span><span className={p.published?'cms-status-live':'cms-status-draft'}>{p.published?'منتشرشده':'پیش‌نویس'}</span></div><h4>{p.eyebrow}</h4><p>{p.title}</p><small>{p.seoTitle||p.title}</small><div className="cms-page-actions"><button className="btn btn-primary" onClick={()=>startEdit(p)}>ویرایش کامل</button>{p.published&&<button className="btn btn-outline" onClick={()=>disable(p)}>خروج از انتشار</button>}<a href={'/services/'+p.slug} target="_blank" rel="noreferrer">مشاهده صفحه ↗</a></div></article>)}</div>}
   </section>
   <section className="cms-modules-section"><div className="cms-section-head"><div><h3>مرکز یکپارچه امکانات سایت</h3><p>دسترسی مستقیم به ماژول‌های موجود؛ همه این بخش‌ها از همین پنل مدیریت می‌شوند.</p></div></div>{moduleGroups.map(group=><div className="cms-module-group" key={group.title}><h4>{group.title}</h4><div className="cms-module-grid">{group.items.map(([title,key,description])=><button key={key} className="cms-module-card" onClick={()=>onOpen(key)}><b>{title}</b><span>{description}</span><small>ورود به مدیریت ←</small></button>)}</div></div>)}</section>
   <section className="cms-extension-note"><div><span className="eyebrow">EXTENSION ARCHITECTURE</span><h3>مرکز افزونه‌ها و توسعه امکانات</h3><p>ماژول‌های داخلی سایت از فهرست بالا قابل مدیریت‌اند. نصب افزونه‌های جدید باید از مسیر بسته‌های معتبر، دارای مجوز، نسخه‌بندی و بررسی امنیتی انجام شود؛ اجرای فایل یا اسکریپت ناشناس در محیط اصلی سایت فعال نیست.</p><p>مرحله بعدی این بخش، ایجاد مخزن افزونه‌های تأییدشده، مدیریت نسخه و وابستگی، تنظیمات اختصاصی، سطح دسترسی و نصب/به‌روزرسانی کنترل‌شده است.</p></div></section>
  </>}
 </div>;
}
