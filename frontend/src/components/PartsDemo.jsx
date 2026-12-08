import React,{useMemo,useState} from 'react';

const parts=[
 {id:'brk-01',name:'لنت ترمز جلو',brand:'ایساکو',oem:'206-4251',cars:['پژو ۲۰۶','پژو ۲۰۷'],price:1850000,stock:'موجود',group:'ترمز',icon:'🛞'},
 {id:'fil-02',name:'فیلتر روغن',brand:'سرکان',oem:'405-OF12',cars:['پژو ۴۰۵','سمند','پژو پارس'],price:320000,stock:'موجود',group:'فیلترها',icon:'⚙️'},
 {id:'sus-03',name:'کمک‌فنر جلو',brand:'KYB',oem:'SA-8820',cars:['سمند','پژو ۴۰۵'],price:2750000,stock:'محدود',group:'تعلیق',icon:'🔩'},
 {id:'eng-04',name:'شمع موتور پایه کوتاه',brand:'NGK',oem:'BKR6E',cars:['پراید','تیبا','ساینا'],price:490000,stock:'موجود',group:'موتور',icon:'🔧'},
 {id:'elc-05',name:'دینام ۹۰ آمپر',brand:'Valeo',oem:'ALT-90A',cars:['پژو ۲۰۶','پژو ۲۰۷','رانا'],price:6850000,stock:'استعلامی',group:'برقی',icon:'⚡'},
 {id:'clu-06',name:'دیسک و صفحه کلاچ',brand:'عظام',oem:'CL-1800',cars:['پراید','تیبا'],price:3950000,stock:'موجود',group:'انتقال قدرت',icon:'⚙️'}
];
const money=n=>new Intl.NumberFormat('fa-IR').format(n)+' تومان';
const btn={border:0,borderRadius:10,padding:'10px 14px',cursor:'pointer',fontWeight:700};
export default function PartsDemo(){
 const [section,setSection]=useState('جست‌وجوی قطعه'),[car,setCar]=useState('همه خودروها'),[query,setQuery]=useState(''),[group,setGroup]=useState('همه گروه‌ها'),[cart,setCart]=useState([]),[rfq,setRfq]=useState(null),[notice,setNotice]=useState('');
 const filtered=useMemo(()=>parts.filter(p=>(car==='همه خودروها'||p.cars.includes(car))&&(group==='همه گروه‌ها'||p.group===group)&&[p.name,p.brand,p.oem].join(' ').toLowerCase().includes(query.toLowerCase())),[car,group,query]);
 const add=p=>{setCart(v=>v.some(x=>x.id===p.id)?v:[...v,p]);setNotice(p.name+' به فهرست درخواست اضافه شد.');};
 const nav=['جست‌وجوی قطعه','درخواست‌های قیمت','تأمین‌کنندگان','پیگیری سفارش'];
 const panel={background:'#fff',border:'1px solid #e5eaf1',borderRadius:14,padding:16,color:'#172033'};
 return <div dir="rtl" style={{background:'#f4f7fb',padding:14,borderRadius:14,color:'#172033',fontFamily:'inherit'}}>
  <div style={{background:'linear-gradient(120deg,#10243e,#174b70)',color:'#fff',padding:20,borderRadius:14,display:'flex',justifyContent:'space-between',gap:12,alignItems:'center',flexWrap:'wrap'}}>
   <div><small style={{color:'#a9d8f4'}}>AUTO PARTS · DEMO</small><h2 style={{margin:'8px 0',fontSize:22}}>مرکز هوشمند قطعات خودرو</h2><p style={{margin:0,color:'#d4e5f2'}}>قطعه مناسب خودروی خود را پیدا کنید و از تأمین‌کنندگان استعلام بگیرید.</p></div>
   <div style={{fontSize:42}}>🚘</div>
  </div>
  <div style={{display:'flex',gap:7,flexWrap:'wrap',margin:'12px 0'}}>{nav.map(x=><button key={x} onClick={()=>setSection(x)} style={{...btn,background:section===x?'#17618e':'#fff',color:section===x?'#fff':'#334155',border:'1px solid #dce5ef'}}>{x}</button>)}</div>
  {section==='جست‌وجوی قطعه'&&<>
   <div style={{...panel,display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:10,marginBottom:12}}>
    <label style={{fontSize:13,fontWeight:700}}>انتخاب خودرو<select value={car} onChange={e=>setCar(e.target.value)} style={field}><option>همه خودروها</option>{['پژو ۲۰۶','پژو ۲۰۷','پژو ۴۰۵','سمند','پژو پارس','پراید','تیبا','ساینا','رانا'].map(x=><option key={x}>{x}</option>)}</select></label>
    <label style={{fontSize:13,fontWeight:700}}>گروه قطعه<select value={group} onChange={e=>setGroup(e.target.value)} style={field}><option>همه گروه‌ها</option>{[...new Set(parts.map(p=>p.group))].map(x=><option key={x}>{x}</option>)}</select></label>
    <label style={{fontSize:13,fontWeight:700}}>نام قطعه یا کد OEM<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="مثلاً BKR6E یا لنت ترمز" style={field}/></label>
   </div>
   <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',margin:'14px 2px'}}><b>قطعات پیشنهادی</b><small style={{color:'#64748b'}}>{filtered.length.toLocaleString('fa-IR')} نتیجه</small></div>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))',gap:10}}>
    {filtered.map(p=><article key={p.id} style={{...panel,padding:14}}>
     <div style={{background:'#eef6fb',borderRadius:12,padding:15,textAlign:'center',fontSize:32}}>{p.icon}</div>
     <div style={{display:'flex',justifyContent:'space-between',gap:6,marginTop:10}}><b>{p.name}</b><small style={{color:p.stock==='موجود'?'#15803d':'#b45309'}}>{p.stock}</small></div>
     <p style={{fontSize:12,color:'#64748b',margin:'7px 0'}}>برند: {p.brand} · OEM: {p.oem}</p><small style={{color:'#64748b'}}>سازگار با: {p.cars.join('، ')}</small>
     <div style={{fontWeight:800,margin:'12px 0'}}>{money(p.price)}</div>
     <button onClick={()=>add(p)} style={{...btn,width:'100%',background:'#17618e',color:'#fff'}}>افزودن به درخواست قیمت</button>
    </article>)}
   </div>
   {!filtered.length&&<p style={{...panel,textAlign:'center'}}>قطعه‌ای با این مشخصات پیدا نشد؛ فیلترها را تغییر دهید.</p>}
  </>}
  {section==='درخواست‌های قیمت'&&<div style={panel}><h3 style={{marginTop:0}}>فهرست استعلام شما</h3>{cart.length?cart.map(p=><div key={p.id} style={{display:'flex',justifyContent:'space-between',gap:10,borderBottom:'1px solid #edf0f4',padding:'10px 0'}}><span>{p.name}<small style={{display:'block',color:'#64748b'}}>کد OEM: {p.oem}</small></span><button onClick={()=>setCart(v=>v.filter(x=>x.id!==p.id))} style={{...btn,background:'#fff1f2',color:'#be123c'}}>حذف</button></div>):<p>هنوز قطعه‌ای انتخاب نشده است.</p>}
   <button disabled={!cart.length} onClick={()=>setRfq({name:'',phone:'',company:''})} style={{...btn,background:cart.length?'#17618e':'#94a3b8',color:'#fff',marginTop:12}}>ثبت درخواست استعلام آزمایشی</button>
  </div>}
  {section==='تأمین‌کنندگان'&&<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))',gap:10}}>{[['پخش قطعات پارس','تهران · قطعات اصلی','⭐ ۴٫۸'],['تأمین خودرو آریا','اصفهان · قطعات بدنه و موتور','⭐ ۴٫۶'],['بازرگانی سپهر','تبریز · قطعات مصرفی','⭐ ۴٫۷']].map(x=><div key={x[0]} style={panel}><b>{x[0]}</b><p style={{color:'#64748b',fontSize:13}}>{x[1]}</p><strong>{x[2]}</strong></div>)}</div>}
  {section==='پیگیری سفارش'&&<div style={panel}><h3 style={{marginTop:0}}>پیگیری سفارش</h3><p>کد سفارش نمایشی را وارد کنید.</p><input placeholder="مثلاً AP-1405-1024" style={field}/><button onClick={()=>setNotice('این بخش در نسخه نمایشی است؛ سفارش واقعی ثبت نشده است.')} style={{...btn,background:'#17618e',color:'#fff',marginRight:8}}>بررسی وضعیت</button></div>}
  {notice&&<div role="status" style={{background:'#e0f2fe',color:'#075985',padding:12,borderRadius:10,marginTop:12,display:'flex',justifyContent:'space-between'}}>{notice}<button onClick={()=>setNotice('')} style={{border:0,background:'transparent',cursor:'pointer'}}>×</button></div>}
  {rfq&&<div style={{position:'fixed',inset:0,background:'#0f172a99',zIndex:9999,display:'grid',placeItems:'center',padding:12}}><form onSubmit={e=>{e.preventDefault();setRfq(null);setCart([]);setNotice('درخواست قیمت آزمایشی ثبت شد؛ هیچ پیام یا سفارش واقعی ارسال نشده است.')}} style={{...panel,width:'min(440px,100%)'}}><h3>ثبت درخواست استعلام</h3><p style={{fontSize:13,color:'#64748b'}}>{cart.length} قلم قطعه انتخاب شده</p>{[['name','نام و نام خانوادگی'],['phone','شماره تماس'],['company','نام شرکت (اختیاری)']].map(([k,l])=><label key={k} style={{display:'block',fontSize:13,margin:'10px 0'}}>{l}<input required={k!=='company'} value={rfq[k]} onChange={e=>setRfq(v=>({...v,[k]:e.target.value}))} style={field}/></label>)}<div style={{display:'flex',gap:8,justifyContent:'flex-end'}}><button type="button" onClick={()=>setRfq(null)} style={{...btn,background:'#e2e8f0'}}>انصراف</button><button style={{...btn,background:'#17618e',color:'#fff'}}>ثبت دمو</button></div></form></div>}
  <div style={{fontSize:11,color:'#64748b',textAlign:'center',padding:12}}>دموی تعاملی · داده‌ها نمونه هستند و هیچ سفارش یا استعلام واقعی ارسال نمی‌شود.</div>
 </div>;
}
const field={display:'block',width:'100%',boxSizing:'border-box',marginTop:6,padding:'10px 12px',border:'1px solid #d8e1eb',borderRadius:9,background:'#fff',color:'#172033'};
