import React,{useMemo,useState} from 'react';

const money=n=>new Intl.NumberFormat('fa-IR').format(n)+' تومان';
const catalog={
 p1:[{name:'هدفون بی‌سیم',price:1250000,icon:'🎧',group:'صوتی'},{name:'ساعت هوشمند',price:2890000,icon:'⌚',group:'پوشیدنی'},{name:'کفش ورزشی',price:1750000,icon:'👟',group:'پوشاک'},{name:'اسپیکر همراه',price:980000,icon:'🔊',group:'صوتی'}],
 p6:[{name:'پیتزای مخصوص',price:285000,icon:'🍕',group:'پیتزا'},{name:'برگر کلاسیک',price:195000,icon:'🍔',group:'برگر'},{name:'سالاد تازه',price:145000,icon:'🥗',group:'پیش‌غذا'},{name:'نوشیدنی خنک',price:65000,icon:'🥤',group:'نوشیدنی'}]
};

function ShowcaseDemo({item}){
 const demo=item.demoData; const [active,setActive]=useState(0); const [notice,setNotice]=useState(''); const [query,setQuery]=useState('');
 const examples=demo.modules.filter(x=>x.includes(query));
 return <div className="demo-screen demo-app" dir="rtl">
  <div className="demo-browser"><span/><span/><span/><b>{demo.title}</b><small>محیط نمایشی</small></div>
  <div className="demo-app-nav">{demo.modules.map((x,i)=><button key={x} className={active===i?'active':''} onClick={()=>{setActive(i);setNotice('')}}>{x}</button>)}</div>
  <div className="demo-welcome"><div><small>داشبورد سامانه</small><h3>{demo.modules[active]}</h3><p>{demo.description}</p></div><b className="demo-icon">{demo.icon}</b></div>
  <div className="demo-stat-row">{demo.stats.map(([label,value])=><div key={label}><small>{label}</small><b>{value}</b></div>)}</div>
  <div className="demo-panel"><h4>{demo.modules[active]}</h4><div className="demo-shop-tools"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="جست‌وجو در بخش‌های نمونه..."/></div>
   {examples.map((x,i)=><div className="demo-list-row" key={x}><span><b>{String(i+1).padStart(2,'0')}</b> · {x}</span><button onClick={()=>setNotice('بخش «'+x+'» در پیش‌نمایش انتخاب شد.')}>مشاهده</button></div>)}
   {!examples.length&&<p>موردی مطابق جست‌وجو پیدا نشد.</p>}
   <button className="demo-primary-action" onClick={()=>setNotice(demo.action+' · عملیات نمایشی انجام شد؛ داده‌ای ذخیره یا ارسال نمی‌شود.')}>{demo.action}</button>
  </div>
  {notice&&<div className="demo-notice" role="status">{notice}<button onClick={()=>setNotice('')}>×</button></div>}
  <div className="demo-footnote">نسخه نمایشی · داده‌ها ساختگی هستند و عملیات به سامانه واقعی متصل نیستند</div>
 </div>;
}

function DemoScreen({item}){
 if(item.demoData) return <ShowcaseDemo item={item}/>;
 const [section,setSection]=useState('خانه'); const [notice,setNotice]=useState(''); const [search,setSearch]=useState('');
 const [cart,setCart]=useState({}); const [category,setCategory]=useState('همه');
 const [selected,setSelected]=useState(0); const [balance,setBalance]=useState(12480000);
 const [amount,setAmount]=useState(''); const [recipient,setRecipient]=useState('');
 const [appointments,setAppointments]=useState([]); const [booked,setBooked]=useState('');
 const [quiz,setQuiz]=useState(-1); const [quizDone,setQuizDone]=useState(false);
 const [playing,setPlaying]=useState(false); const [progress,setProgress]=useState(65);
 const [corporateTab,setCorporateTab]=useState('معرفی شرکت');
 const notifyDemo=m=>{setNotice(m);};
 const shop=catalog[item.id]; const cartCount=Object.values(cart).reduce((a,b)=>a+b,0);
 const total=shop?shop.reduce((sum,p)=>sum+p.price*(cart[p.name]||0),0):0;
 const visibleProducts=useMemo(()=>shop?.filter(p=>(category==='همه'||p.group===category)&&p.name.includes(search))||[],[shop,category,search]);
 const headings={p1:'فروشگاه آنلاین',p2:'پنل مدیریت درمانگاه',p3:'همراه بانک نوین',p4:'سامانه آموزش آنلاین',p5:'وب‌سایت گروه صنعتی',p6:'سفارش آنلاین غذا'};
 const nav=item.id==='p2'?['خانه','نوبت‌دهی','بیماران','گزارش‌ها']:item.id==='p3'?['خانه','انتقال وجه','قبض‌ها','تراکنش‌ها']:item.id==='p4'?['خانه','دوره‌ها','آزمون','گواهی‌ها']:item.id==='p5'?['خانه','خدمات','پروژه‌ها','تماس']:['خانه','فروشگاه','سبد خرید'];
 const addToCart=p=>{setCart(v=>({...v,[p.name]:(v[p.name]||0)+1}));notifyDemo(p.name+' به سبد اضافه شد.');};
 const removeFromCart=p=>setCart(v=>({...v,[p.name]:Math.max(0,(v[p.name]||0)-1)}));
 const header=<div className="demo-browser"><span/><span/><span/><b>{headings[item.id]||'پیش‌نمایش تعاملی'}</b><small>محیط نمایشی</small></div>;
 const menu=<div className="demo-app-nav">{nav.map(x=><button key={x} className={section===x?'active':''} onClick={()=>{setSection(x);setNotice('')}}>{x}</button>)}</div>;
 const stats=(values)=><div className="demo-stat-row">{values.map(([a,b])=><div key={a}><small>{a}</small><b>{b}</b></div>)}</div>;
 const shopView=<><div className="demo-welcome"><div><small>{item.id==='p6'?'منوی رستوران':'فروشگاه اینترنتی'}</small><h3>{item.id==='p6'?'طعم دلخواهت را انتخاب کن':'محصولات منتخب'}</h3><p>جست‌وجو کن، جزئیات را ببین و به سبد خرید اضافه کن.</p></div><b className="demo-icon">{item.id==='p6'?'🍽':'⌕'}</b></div><div className="demo-shop-tools"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="جست‌وجوی محصول..."/><select value={category} onChange={e=>setCategory(e.target.value)}><option>همه</option>{[...new Set((shop||[]).map(p=>p.group))].map(x=><option key={x}>{x}</option>)}</select></div><div className="demo-product-grid">{visibleProducts.map(p=><div className="demo-product" key={p.name}><div className="demo-product-art">{p.icon}</div><b>{p.name}</b><small>{money(p.price)}</small><button onClick={()=>addToCart(p)}>افزودن به سبد</button></div>)}</div><div className="demo-cart-bar"><span>سبد خرید: {cartCount} مورد · {money(total)}</span><button onClick={()=>setSection('سبد خرید')}>مشاهده سبد</button></div></>;
 const cartView=<div className="demo-panel"><h4>سبد خرید شما</h4>{(shop||[]).filter(p=>cart[p.name]).map(p=><div className="demo-cart-line" key={p.name}><span>{p.icon} {p.name}<small>{money(p.price)}</small></span><div><button onClick={()=>removeFromCart(p)}>−</button><b>{cart[p.name]}</b><button onClick={()=>addToCart(p)}>+</button></div></div>)}{!cartCount&&<p>سبد خرید خالی است؛ از بخش فروشگاه محصولی انتخاب کنید.</p>}<div className="demo-total"><b>مبلغ قابل پرداخت</b><strong>{money(total)}</strong></div><button className="demo-primary-action" onClick={()=>notifyDemo(cartCount?'سفارش آزمایشی شما ثبت شد؛ پرداخت واقعی انجام نمی‌شود.':'ابتدا محصولی به سبد اضافه کنید.')}>ثبت سفارش آزمایشی</button></div>;
 const clinicView=<><div className="demo-welcome"><div><small>سامانه پذیرش</small><h3>مدیریت نوبت‌های درمانگاه</h3><p>نوبت جدید رزرو کنید یا برنامه پزشکان را ببینید.</p></div><b className="demo-icon">✚</b></div>{stats([['نوبت امروز','۲۴'],['پرونده فعال','۱۸۰'],['پزشک حاضر','۸']])}<div className="demo-panel"><h4>{section==='نوبت‌دهی'?'رزرو نوبت جدید':'نوبت‌های نزدیک'}</h4>{['دکتر احمدی · قلب و عروق','دکتر رضایی · پوست و مو','دکتر محمدی · عمومی'].map((x,i)=><div className="demo-list-row" key={x}><span><b>{['۰۹:۳۰','۱۰:۱۵','۱۱:۰۰'][i]}</b> · {x}</span><button onClick={()=>{setBooked(x);setAppointments(v=>[...v,x]);notifyDemo('نوبت برای '+x+' رزرو شد.')}}>{appointments.includes(x)?'رزرو شد':'رزرو نوبت'}</button></div>)}</div><div className="demo-panel"><h4>اطلاعات رزرو انتخاب‌شده</h4><p>{booked||'هنوز نوبتی انتخاب نشده است.'}</p></div></>;
 const bankView=<><div className="demo-bank-balance"><small>موجودی قابل برداشت</small><strong>{money(balance)}</strong><span>شماره حساب: ۶۰۳۷ •••• •••• ۱۲۸۴</span></div><div className="demo-bank-actions">{['انتقال وجه','کارت‌به‌کارت','پرداخت قبض'].map((x,i)=><button key={x} onClick={()=>setSection(x)}>{['⇄','▣','✓'][i]}<small>{x}</small></button>)}</div>{section==='انتقال وجه'||section==='کارت‌به‌کارت'?<div className="demo-panel"><h4>{section} آزمایشی</h4><label>شماره مقصد<input value={recipient} onChange={e=>setRecipient(e.target.value)} placeholder="شماره کارت یا شبا"/></label><label>مبلغ (تومان)<input inputMode="numeric" value={amount} onChange={e=>setAmount(e.target.value.replace(/[^0-9]/g,''))} placeholder="مثلاً ۵۰۰۰۰"/></label><button className="demo-primary-action" onClick={()=>{const n=Number(amount);if(recipient.length<8||!n||n>balance){notifyDemo('شماره مقصد یا مبلغ واردشده معتبر نیست.');return}setBalance(v=>v-n);setAmount('');setRecipient('');notifyDemo('انتقال آزمایشی با موفقیت انجام شد.')}}>تأیید انتقال آزمایشی</button></div>:<div className="demo-panel"><h4>تراکنش‌های اخیر</h4><div className="demo-list-row"><span>خرید اینترنتی</span><b>−۲۵۰٬۰۰۰</b></div><div className="demo-list-row"><span>واریز حقوق</span><b>+۸٬۰۰۰٬۰۰۰</b></div></div>}</>;
 const lmsView=<><div className="demo-welcome"><div><small>آکادمی مهارت</small><h3>مسیر یادگیری شما</h3><p>جلسه را انتخاب کنید و پیشرفتتان را دنبال کنید.</p></div><b className="demo-icon">▶</b></div><div className="demo-progress"><span>پیشرفت دوره</span><b>{progress}٪</b><i><em style={{width:progress+'%'}}/></i></div><div className="demo-panel"><h4>فهرست جلسات</h4>{['آشنایی با محیط دوره','مبانی و مفاهیم اصلی','ساخت اولین پروژه'].map((x,i)=><button className={selected===i?'demo-lesson active':'demo-lesson'} key={x} onClick={()=>{setSelected(i);setPlaying(false)}}><span>۰{i+1}</span>{x}<b>{selected===i?'انتخاب شده':'▶'}</b></button>)}<div className="demo-player"><div>▶</div><b>{['آشنایی با محیط دوره','مبانی و مفاهیم اصلی','ساخت اولین پروژه'][selected]}</b><button onClick={()=>{setPlaying(v=>!v);setProgress(v=>Math.min(100,v+5))}}>{playing?'توقف جلسه':'شروع جلسه نمایشی'}</button></div></div>{section==='آزمون'&&<div className="demo-panel"><h4>آزمون کوتاه</h4><p>کدام گزینه برای ساختاردهی صفحه وب استفاده می‌شود؟</p>{['HTML','CSS','SQL'].map((x,i)=><button className={quiz===i?'demo-quiz-option active':'demo-quiz-option'} key={x} onClick={()=>{setQuiz(i);setQuizDone(false)}}>{x}</button>)}<button className="demo-primary-action" onClick={()=>{setQuizDone(true);notifyDemo(quiz===0?'آفرین! پاسخ درست است.':'پاسخ درست HTML است؛ دوباره تلاش کن.')}}>بررسی پاسخ</button>{quizDone&&<small>نتیجه آزمون نمایشی ثبت شد.</small>}</div>}</>;
 const corporateView=<><div className="demo-corporate-hero"><small>گروه صنعتی پارسیان</small><h3>{corporateTab==='معرفی شرکت'?'راهکارهای نوآورانه برای آینده‌ای پایدار':corporateTab==='خدمات'?'خدمات مهندسی و فناوری':'پروژه‌های منتخب گروه'}</h3><p>تجربه، تخصص و فناوری در کنار هم.</p><button onClick={()=>notifyDemo('درخواست شما در نسخه نمایشی ثبت شد.')}>درخواست مشاوره</button></div>{stats([['سال تجربه','۲۵+'],['پروژه موفق','۱۲۰'],['واحد تخصصی','۸']])}<div className="demo-corporate-tabs">{['معرفی شرکت','خدمات','پروژه‌ها'].map(x=><button className={corporateTab===x?'active':''} key={x} onClick={()=>setCorporateTab(x)}>{x}</button>)}</div><div className="demo-panel"><h4>{corporateTab}</h4><p>{corporateTab==='معرفی شرکت'?'ما با تکیه بر تخصص نیروهای انسانی و فناوری‌های روز، راهکارهای صنعتی ارائه می‌کنیم.':corporateTab==='خدمات'?'مشاوره مهندسی، طراحی و اجرای پروژه، پشتیبانی و نگهداری تخصصی.':'پروژه‌های زیرساخت، هوشمندسازی و توسعه سامانه‌های سازمانی.'}</p></div></>;
 return <div className="demo-screen demo-app" dir="rtl">{header}{menu}
  {shop?(section==='سبد خرید'?cartView:shopView):item.id==='p2'?clinicView:item.id==='p3'?bankView:item.id==='p4'?lmsView:corporateView}
  {notice&&<div className="demo-notice" role="status">{notice}<button onClick={()=>setNotice('')}>×</button></div>}
  <div className="demo-footnote">نسخه نمایشی · اطلاعات و تراکنش‌ها واقعی نیستند</div>
 </div>;
}

export default function PortfolioCard({item}){
 const [open,setOpen]=useState(false); const [activeImage,setActiveImage]=useState(0); const [tab,setTab]=useState('demo');
 const initials=item.title.trim().slice(0,2); const previewById={p1:'/project-demo/gallery-1.svg',p2:'/project-demo/clinic.svg',p3:'/project-demo/mobile.svg',p4:'/project-demo/lms.svg',p5:'/project-demo/corporate.svg',p6:'/project-demo/restaurant.svg'}; const images=item.images?.length?item.images:[previewById[item.id]||'/project-demo/software.svg'];
 const showGallery=()=>{setActiveImage(0);setTab('demo');setOpen(true)};
 return <>
  <article className="portfolio-card-v2" style={{'--accent':item.accent||'#22d3ee'}} onClick={showGallery} role="button" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showGallery()}}}>
   <div className="portfolio-art">{images[0]?<img src={images[0]} alt={`${item.title} - پیش‌نمایش پروژه`} loading="lazy"/>:<><span className="art-grid"/><span className="art-code">{initials}</span></>}<span className="art-year">{item.year}</span><span className="art-arrow">↗</span><span className="portfolio-demo-chip">مشاهده دمو</span></div>
   <div className="portfolio-body"><div className="portfolio-topline"><span>{item.client}</span><span>{item.category}</span></div><h3>{item.title}</h3><p>{item.summary}</p><div className="portfolio-bottom"><div className="stack-row">{(item.stack||[]).slice(0,3).map(s=><span className="badge" key={s}>{s}</span>)}</div><div className="portfolio-actions"><button type="button" className="portfolio-view gallery-trigger" onClick={e=>{e.stopPropagation();showGallery()}}>مشاهده دمو و تصاویر ↗</button>{item.liveUrl&&item.liveUrl!=='#'&&<a className="portfolio-live-link" href={item.liveUrl} target="_blank" rel="noreferrer" onClick={e=>e.stopPropagation()}>{item.liveLabel||'مشاهده سایت'} ↗</a>}</div></div></div>
  </article>
  {open&&<div className="modal-backdrop portfolio-demo-backdrop" onClick={()=>setOpen(false)}><div className="editor-modal portfolio-modal" onClick={e=>e.stopPropagation()}>
   <div className="panel-title"><div><h2>{item.title}</h2><span className="muted">{item.client} · پیش‌نمایش تعاملی</span></div><button type="button" aria-label="بستن" onClick={()=>setOpen(false)}>×</button></div>
   <div className="portfolio-demo-tabs"><button className={tab==='demo'?'active':''} onClick={()=>setTab('demo')}>دموی تعاملی</button><button className={tab==='gallery'?'active':''} onClick={()=>setTab('gallery')}>تصاویر پروژه ({images.length})</button></div>
   {tab==='demo'?<DemoScreen item={item}/>:<><div className="portfolio-gallery-main"><button type="button" className="gallery-nav" onClick={()=>setActiveImage((activeImage-1+images.length)%images.length)}>‹</button><img src={images[activeImage]} alt={`${item.title} ${activeImage+1}`}/><button type="button" className="gallery-nav" onClick={()=>setActiveImage((activeImage+1)%images.length)}>›</button></div><div className="portfolio-thumbs">{images.map((x,i)=><button type="button" key={x} className={i===activeImage?'active':''} onClick={()=>setActiveImage(i)}><img src={x} alt=""/></button>)}</div></>}
   <small className="demo-disclaimer">این محیط، دموی نمایشی برای آشنایی با ظاهر و روند کار است و به اطلاعات یا سامانه واقعی متصل نیست.</small>
  </div></div>}
 </>
}
