import React, { useMemo, useState } from 'react';

const gallery = [
  { src: 'https://raw.githubusercontent.com/mobinatec/parts/main/frontend/public/images/vehicles/hero-car.jpg', title: 'تصویر اصلی سامانه قطعات خودرو' },
  { src: 'https://raw.githubusercontent.com/mobinatec/parts/main/frontend/public/images/vehicles/part-placeholder.svg', title: 'نمای قطعه' },
  { src: 'https://raw.githubusercontent.com/mobinatec/parts/main/frontend/public/images/vehicles/car-placeholder.svg', title: 'انتخاب خودرو' },
];
const fixtures = [
  {id:1,name:'لنت ترمز جلو',brand:'تکستار',oem:'04465-####',category:'ترمز',vehicle:'تویوتا کمری',price:1850000,stock:12},
  {id:2,name:'فیلتر روغن',brand:'مان',oem:'W 67/1',category:'فیلترها',vehicle:'تویوتا کمری',price:420000,stock:28},
  {id:3,name:'شمع موتور',brand:'NGK',oem:'BKR6E',category:'موتور',vehicle:'پژو ۲۰۷',price:310000,stock:0},
  {id:4,name:'دیسک ترمز جلو',brand:'بوش',oem:'0986479###',category:'ترمز',vehicle:'پژو ۲۰۷',price:2350000,stock:5},
];
const money = n => new Intl.NumberFormat('fa-IR').format(n) + ' تومان';

export default function PartsPortfolioCard() {
 const [open,setOpen]=useState(false),[tab,setTab]=useState('catalog'),[photo,setPhoto]=useState(0);
 const [query,setQuery]=useState(''),[vehicle,setVehicle]=useState('همه خودروها'),[category,setCategory]=useState('همه دسته‌ها');
 const [compare,setCompare]=useState([]),[rfq,setRfq]=useState(null),[qty,setQty]=useState(1),[sent,setSent]=useState(false);
 const visible=useMemo(()=>fixtures.filter(p=>(vehicle==='همه خودروها'||p.vehicle===vehicle)&&(category==='همه دسته‌ها'||p.category===category)&&(p.name+' '+p.brand+' '+p.oem).toLowerCase().includes(query.toLowerCase())),[query,vehicle,category]);
 const show=()=>{setOpen(true);setTab('catalog')};
 const toggle=id=>setCompare(v=>v.includes(id)?v.filter(x=>x!==id):v.length<3?[...v,id]:v);
 return <>
  <article className="portfolio-card-v2" style={{'--accent':'#e0a23b'}} role="button" tabIndex={0} onClick={show} onKeyDown={e=>{if(e.key==='Enter'||e.key===' ')show()}}>
   <div className="portfolio-art"><img src={gallery[0].src} alt="سامانه تأمین قطعات خودرو" loading="lazy"/><span className="art-year">۲۰۲۶</span><span className="art-arrow">↗</span><span className="portfolio-demo-chip">دموی سامانه پارت</span></div>
   <div className="portfolio-body"><div className="portfolio-topline"><span>MobinaTec · محصول اختصاصی</span><span>B2B</span></div>
    <h3>سامانه هوشمند تأمین و استعلام قطعات خودرو</h3>
    <p>کاتالوگ قطعات، جست‌وجوی OEM، انتخاب خودرو، شبکه تأمین‌کنندگان، مقایسه و ثبت درخواست استعلام قیمت.</p>
    <div className="portfolio-bottom"><div className="stack-row"><span className="badge">React</span><span className="badge">FastAPI</span><span className="badge">PostgreSQL</span></div>
     <div className="portfolio-actions"><button type="button" className="portfolio-view gallery-trigger" onClick={e=>{e.stopPropagation();show()}}>مشاهده دمو و گالری ↗</button><a className="portfolio-live-link" href="https://parts.mobinatec.ir" target="_blank" rel="noreferrer" onClick={e=>e.stopPropagation()}>ورود به سایت اصلی ↗</a></div>
    </div>
   </div>
  </article>
  {open&&<div className="modal-backdrop portfolio-demo-backdrop" onClick={()=>setOpen(false)}><div className="editor-modal portfolio-modal" onClick={e=>e.stopPropagation()}>
   <div className="panel-title"><div><h2>سامانه پارت | تأمین هوشمند قطعات خودرو</h2><span className="muted">محیط نمایشی مستقل با داده نمونه</span></div><button type="button" aria-label="بستن" onClick={()=>setOpen(false)}>×</button></div>
   <div className="portfolio-demo-tabs">
    <button className={tab==='catalog'?'active':''} onClick={()=>setTab('catalog')}>کاتالوگ و جست‌وجو</button>
    <button className={tab==='compare'?'active':''} onClick={()=>setTab('compare')}>مقایسه ({compare.length})</button>
    <button className={tab==='gallery'?'active':''} onClick={()=>setTab('gallery')}>گالری تصاویر</button>
    <a className="btn btn-primary" href="https://parts.mobinatec.ir" target="_blank" rel="noreferrer">سایت اصلی ↗</a>
   </div>
   {tab==='catalog'&&<section dir="rtl" style={{padding:22,background:'var(--bg)',margin:16,borderRadius:16}}>
    <small style={{color:'var(--cyan)'}}>AUTO PARTS PROCUREMENT</small><h3>کاتالوگ قطعات خودرو</h3><p style={{color:'var(--muted)',margin:'6px 0 16px'}}>جست‌وجو بر اساس نام، برند و کد OEM؛ فیلتر بر اساس خودروی سازگار.</p>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:10}}>
     <input aria-label="جست‌وجوی قطعه" placeholder="نام قطعه، برند یا OEM..." value={query} onChange={e=>setQuery(e.target.value)}/>
     <select aria-label="انتخاب خودرو" value={vehicle} onChange={e=>setVehicle(e.target.value)}><option>همه خودروها</option><option>تویوتا کمری</option><option>پژو ۲۰۷</option></select>
     <select aria-label="دسته‌بندی" value={category} onChange={e=>setCategory(e.target.value)}><option>همه دسته‌ها</option><option>ترمز</option><option>فیلترها</option><option>موتور</option></select>
    </div>
    <p style={{margin:'14px 0 8px',fontWeight:700}}>{visible.length} قطعه نمونه</p>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(205px,1fr))',gap:12}}>
     {visible.map(p=><article key={p.id} style={{padding:14,border:'1px solid var(--line)',borderRadius:13,background:'var(--surface)'}}>
      <img src={gallery[1].src} alt="" style={{height:65,width:'100%',objectFit:'contain',background:'var(--surface-2)',borderRadius:9}}/>
      <b>{p.name}</b><p style={{fontSize:'.78rem',color:'var(--muted)'}}>برند {p.brand} · OEM: {p.oem}</p><small>سازگار با {p.vehicle}</small><div style={{fontWeight:800,margin:'8px 0'}}>{money(p.price)}</div>
      <small style={{color:p.stock?'#16a36a':'#d18a30'}}>{p.stock?'موجودی نمونه: '+p.stock:'نیازمند استعلام موجودی'}</small>
      <div style={{display:'flex',gap:7,marginTop:10,flexWrap:'wrap'}}><button className="btn btn-primary" onClick={()=>{setRfq(p);setSent(false);setQty(1);setTab('rfq')}}>استعلام قیمت</button><button className="btn btn-outline" onClick={()=>toggle(p.id)}>{compare.includes(p.id)?'حذف از مقایسه':'مقایسه'}</button></div>
     </article>)}
    </div>
   </section>}
   {tab==='compare'&&<section dir="rtl" style={{padding:24}}><h3>مقایسه قطعات انتخاب‌شده</h3>{fixtures.filter(p=>compare.includes(p.id)).map(p=><div className="card" key={p.id} style={{marginTop:10}}><b>{p.name}</b><p>{p.brand} · {p.oem} · {p.vehicle} · {money(p.price)}</p></div>)}{!compare.length&&<p>برای مقایسه، قطعات را از کاتالوگ انتخاب کنید.</p>}<button className="btn btn-outline" onClick={()=>setTab('catalog')}>بازگشت به کاتالوگ</button></section>}
   {tab==='rfq'&&<section dir="rtl" style={{padding:24}}><h3>درخواست استعلام قیمت</h3><p style={{color:'var(--muted)',margin:'8px 0 16px'}}>این گردش‌کار نمایشی است و به تأمین‌کننده یا سامانه عملیاتی ارسال نمی‌شود.</p>{rfq&&<div className="card" style={{maxWidth:500}}><b>{rfq.name}</b><p>{rfq.vehicle} · کد OEM: {rfq.oem}</p><label>تعداد موردنیاز<input type="number" min="1" max="99" value={qty} onChange={e=>setQty(Math.max(1,Math.min(99,Number(e.target.value)||1)))}/></label>{sent?<p style={{color:'var(--cyan)',marginTop:12}}>درخواست آزمایشی آماده شد. برای ثبت واقعی وارد سایت اصلی شوید.</p>:<button className="btn btn-primary" style={{marginTop:14}} onClick={()=>setSent(true)}>ثبت درخواست آزمایشی</button>}<a className="btn btn-outline" style={{marginInlineStart:8}} href="https://parts.mobinatec.ir" target="_blank" rel="noreferrer">ثبت واقعی در سامانه</a></div>}</section>}
   {tab==='gallery'&&<><div className="portfolio-gallery-main"><button className="gallery-nav" onClick={()=>setPhoto((photo+gallery.length-1)%gallery.length)}>‹</button><div><img src={gallery[photo].src} alt={gallery[photo].title}/><p style={{textAlign:'center',color:'var(--muted)',marginTop:8}}>{gallery[photo].title}</p></div><button className="gallery-nav" onClick={()=>setPhoto((photo+1)%gallery.length)}>›</button></div><div className="portfolio-thumbs">{gallery.map((g,i)=><button type="button" key={g.src} className={photo===i?'active':''} onClick={()=>setPhoto(i)}><img src={g.src} alt={g.title}/></button>)}</div></>}
   <small className="demo-disclaimer">داده‌های این دمو نمونه‌اند؛ قیمت، موجودی، استعلام و سفارش واقعی فقط در سایت اصلی معتبر است.</small>
  </div></div>}
 </>;
}
