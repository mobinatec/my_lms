import React,{useEffect,useState} from 'react';
import {getAdminCoupons,getAdminCouponReport,createAdminCoupon,updateAdminCoupon,deactivateAdminCoupon} from '../api/client.js';
import {notify} from './NotificationCenter.jsx';
const fresh={code:'',title:'',description:'',discountType:'percent',discountValue:10,minOrderAmount:0,maxDiscountAmount:'',usageLimit:'',perUserLimit:1,startsAt:'',endsAt:'',applicablePlanKeys:[],active:true};
const money=n=>Number(n||0).toLocaleString('fa-IR');
export default function CouponsPanel(){
 const [items,setItems]=useState([]),[report,setReport]=useState([]),[form,setForm]=useState(fresh),[editing,setEditing]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const load=async()=>{const [a,b]=await Promise.all([getAdminCoupons(),getAdminCouponReport()]);setItems(a.data||[]);setReport(b.data||[])};
 useEffect(()=>{load().catch(e=>setError(e.response?.data?.message||'دریافت کوپن‌ها ناموفق بود'))},[]);
 const edit=x=>{setEditing(x.id);setForm({...fresh,...x,startsAt:x.startsAt?String(x.startsAt).slice(0,16):'',endsAt:x.endsAt?String(x.endsAt).slice(0,16):'',maxDiscountAmount:x.maxDiscountAmount??'',usageLimit:x.usageLimit??''});setError('')};
 const reset=()=>{setEditing(null);setForm(fresh);setError('')};
 const submit=async e=>{e.preventDefault();setBusy(true);setError('');const payload={...form,discountValue:Number(form.discountValue),minOrderAmount:Number(form.minOrderAmount||0),maxDiscountAmount:form.maxDiscountAmount===''?null:Number(form.maxDiscountAmount),usageLimit:form.usageLimit===''?null:Number(form.usageLimit),perUserLimit:Number(form.perUserLimit),startsAt:form.startsAt||null,endsAt:form.endsAt||null};try{if(editing)await updateAdminCoupon(editing,payload);else await createAdminCoupon(payload);await load();reset();notify('کوپن با موفقیت ذخیره شد.','success')}catch(e){setError(e.response?.data?.message||e.message||'ذخیره کوپن ناموفق بود')}finally{setBusy(false)}};
 const remove=async id=>{if(!confirm('این کوپن غیرفعال شود؟'))return;try{await deactivateAdminCoupon(id);await load();notify('کوپن غیرفعال شد.','success')}catch(e){notify(e.response?.data?.message||'غیرفعال‌سازی ناموفق بود','error')}};
 const field=(label,key,type='text',extra={})=><label className="field">{label}<input className="admin-input" type={type} value={form[key]??''} onChange={e=>setForm(v=>({...v,[key]:e.target.value}))} {...extra}/></label>;
 return <div className="admin-content">
  <div className="admin-panel" style={{padding:18,marginBottom:18}}><div className="section-head"><h2>{editing?'ویرایش کوپن':'ساخت کوپن تخفیف'}</h2><p>کوپن‌ها در مرحله پیش‌نمایش و ثبت سفارش اعتبارسنجی می‌شوند؛ مصرف فقط بعد از پرداخت موفق نهایی می‌شود.</p></div>
   <form onSubmit={submit} className="admin-form-grid" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(210px,1fr))',gap:12}}>
    {field('کد کوپن','code','text',{required:true,placeholder:'NOWRUZ20'})}{field('عنوان داخلی','title','text',{required:true})}
    <label className="field">نوع تخفیف<select className="admin-input" value={form.discountType} onChange={e=>setForm(v=>({...v,discountType:e.target.value}))}><option value="percent">درصدی</option><option value="fixed">مبلغ ثابت (تومان)</option></select></label>
    {field('مقدار تخفیف','discountValue','number',{required:true,min:1,step:'any'})}{field('حداقل مبلغ سفارش (تومان)','minOrderAmount','number',{min:0})}
    {field('سقف مبلغ تخفیف (اختیاری)','maxDiscountAmount','number',{min:1})}{field('سقف کل استفاده (خالی = نامحدود)','usageLimit','number',{min:1})}
    {field('سقف استفاده هر کاربر','perUserLimit','number',{min:1,required:true})}{field('شروع اعتبار','startsAt','datetime-local')}{field('پایان اعتبار','endsAt','datetime-local')}
    <label className="field" style={{gridColumn:'1/-1'}}>پلن‌های مجاز (اختیاری؛ خالی = همه پلن‌ها)<input className="admin-input" value={(form.applicablePlanKeys||[]).join(', ')} onChange={e=>setForm(v=>({...v,applicablePlanKeys:e.target.value.split(',').map(x=>x.trim()).filter(Boolean)}))} placeholder="normal, vip"/></label>
    <label className="field" style={{gridColumn:'1/-1'}}>توضیحات<input className="admin-input" value={form.description||''} onChange={e=>setForm(v=>({...v,description:e.target.value}))}/></label>
    <label style={{display:'flex',alignItems:'center',gap:8}}><input type="checkbox" checked={!!form.active} onChange={e=>setForm(v=>({...v,active:e.target.checked}))}/> فعال</label>
    {error&&<div className="form-msg show err" style={{gridColumn:'1/-1'}}>{error}</div>}
    <div style={{gridColumn:'1/-1',display:'flex',gap:8}}><button className="btn btn-primary" disabled={busy}>{busy?'در حال ذخیره...':editing?'ذخیره تغییرات':'ایجاد کوپن'}</button>{editing&&<button type="button" className="btn btn-outline" onClick={reset}>انصراف</button>}</div>
   </form>
  </div>
  <div className="admin-panel" style={{padding:18,marginBottom:18}}><h2>گزارش عملکرد کوپن‌ها</h2><div style={{overflowX:'auto'}}><table className="admin-table" style={{width:'100%'}}><thead><tr><th>کد</th><th>عنوان</th><th>تعداد مصرف موفق</th><th>مجموع تخفیف</th></tr></thead><tbody>{report.map(x=><tr key={x.id}><td>{x.code}</td><td>{x.title}</td><td>{money(x.redemptions)}</td><td>{money(x.totalDiscount)} تومان</td></tr>)}{!report.length&&<tr><td colSpan="4">هنوز مصرف موفقی ثبت نشده است.</td></tr>}</tbody></table></div></div>
  <div className="admin-panel" style={{padding:18}}><h2>فهرست کوپن‌ها</h2><div style={{overflowX:'auto'}}><table className="admin-table" style={{width:'100%',minWidth:900}}><thead><tr><th>کد</th><th>تخفیف</th><th>اعتبار</th><th>مصرف</th><th>وضعیت</th><th>عملیات</th></tr></thead><tbody>{items.map(x=><tr key={x.id}><td><b>{x.code}</b><div>{x.title}</div></td><td>{x.discountType==='percent'?String(x.discountValue)+'٪':money(x.discountValue)+' تومان'}</td><td>{x.startsAt?new Date(x.startsAt).toLocaleDateString('fa-IR'):'بدون شروع'} تا {x.endsAt?new Date(x.endsAt).toLocaleDateString('fa-IR'):'بدون انقضا'}</td><td>{money(x.usedCount)} / {x.usageLimit??'∞'}</td><td>{x.active?'فعال':'غیرفعال'}</td><td><button className="btn btn-outline" onClick={()=>edit(x)}>ویرایش</button> <button className="btn btn-outline" disabled={!x.active} onClick={()=>remove(x.id)}>غیرفعال‌سازی</button></td></tr>)}{!items.length&&<tr><td colSpan="6">هنوز کوپنی ساخته نشده است.</td></tr>}</tbody></table></div></div>
 </div>
}
