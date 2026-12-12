const {getPool}=require('../../infra/database');
const normalizeCode=value=>String(value||'').trim().toUpperCase().replace(/\s+/g,'');
function normalize(payload,current={}){
 const code=normalizeCode(payload.code??current.code);
 const title=String(payload.title??current.title??'').trim();
 const type=String(payload.discountType??payload.discount_type??current.discount_type??'percent');
 const value=Number(payload.discountValue??payload.discount_value??current.discount_value);
 const min=Number(payload.minOrderAmount??payload.min_order_amount??current.min_order_amount??0);
 const maxRaw=Object.prototype.hasOwnProperty.call(payload,'maxDiscountAmount')?payload.maxDiscountAmount:Object.prototype.hasOwnProperty.call(payload,'max_discount_amount')?payload.max_discount_amount:current.max_discount_amount;
 const max=maxRaw===''||maxRaw==null?null:Number(maxRaw);
 const usageRaw=Object.prototype.hasOwnProperty.call(payload,'usageLimit')?payload.usageLimit:Object.prototype.hasOwnProperty.call(payload,'usage_limit')?payload.usage_limit:current.usage_limit;
 const usage=usageRaw===''||usageRaw==null?null:Number(usageRaw);
 const perUser=Number(payload.perUserLimit??payload.per_user_limit??current.per_user_limit??1);
 const plans=payload.applicablePlanKeys??payload.applicable_plan_keys??current.applicable_plan_keys??[];
 const starts=Object.prototype.hasOwnProperty.call(payload,'startsAt')?payload.startsAt:Object.prototype.hasOwnProperty.call(payload,'starts_at')?payload.starts_at:current.starts_at??null;
 const ends=Object.prototype.hasOwnProperty.call(payload,'endsAt')?payload.endsAt:Object.prototype.hasOwnProperty.call(payload,'ends_at')?payload.ends_at:current.ends_at??null;
 if(!/^[A-Z0-9_-]{3,64}$/.test(code))throw Error('کد کوپن باید ۳ تا ۶۴ نویسه و شامل حروف لاتین، عدد، خط تیره یا زیرخط باشد');
 if(!title)throw Error('عنوان کوپن الزامی است');
 if(!['percent','fixed'].includes(type))throw Error('نوع تخفیف معتبر نیست');
 if(!Number.isFinite(value)||value<=0||(type==='percent'&&value>100))throw Error('مقدار تخفیف معتبر نیست');
 if(!Number.isFinite(min)||min<0)throw Error('حداقل مبلغ سفارش معتبر نیست');
 if(max!==null&&(!Number.isFinite(max)||max<=0))throw Error('سقف تخفیف معتبر نیست');
 if(usage!==null&&(!Number.isInteger(usage)||usage<1))throw Error('سقف مصرف باید عدد صحیح مثبت باشد');
 if(!Number.isInteger(perUser)||perUser<1)throw Error('محدودیت هر کاربر باید عدد صحیح مثبت باشد');
 if(!Array.isArray(plans))throw Error('فهرست پلن‌ها معتبر نیست');
 const start=starts?new Date(starts):null, end=ends?new Date(ends):null;
 if(start&&Number.isNaN(start.getTime()))throw Error('تاریخ شروع معتبر نیست');
 if(end&&Number.isNaN(end.getTime()))throw Error('تاریخ پایان معتبر نیست');
 if(start&&end&&end<=start)throw Error('تاریخ پایان باید بعد از تاریخ شروع باشد');
 return {code,title,description:String(payload.description??current.description??''),discountType:type,discountValue:value,minOrderAmount:min,maxDiscountAmount:max,usageLimit:usage,perUserLimit:perUser,startsAt:start,endsAt:end,applicablePlanKeys:plans.map(x=>String(x).trim()).filter(Boolean),active:payload.active??current.active??true};
}
function dto(x){return {...x,discountValue:Number(x.discount_value),minOrderAmount:Number(x.min_order_amount),maxDiscountAmount:x.max_discount_amount==null?null:Number(x.max_discount_amount),usageLimit:x.usage_limit==null?null:Number(x.usage_limit),perUserLimit:Number(x.per_user_limit),applicablePlanKeys:x.applicable_plan_keys||[],usedCount:Number(x.used_count||0),discountType:x.discount_type,startsAt:x.starts_at,endsAt:x.ends_at};}
async function list(){const r=await getPool().query(`SELECT c.*,COUNT(r.id) FILTER(WHERE r.status='redeemed')::int AS used_count FROM discount_coupons c LEFT JOIN coupon_redemptions r ON r.coupon_id=c.id GROUP BY c.id ORDER BY c.created_at DESC`);return r.rows.map(dto)}
async function create(payload){const x=normalize(payload);const r=await getPool().query(`INSERT INTO discount_coupons(code,title,description,discount_type,discount_value,min_order_amount,max_discount_amount,usage_limit,per_user_limit,starts_at,ends_at,applicable_plan_keys,active) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,[x.code,x.title,x.description,x.discountType,x.discountValue,x.minOrderAmount,x.maxDiscountAmount,x.usageLimit,x.perUserLimit,x.startsAt,x.endsAt,x.applicablePlanKeys,x.active]);return dto(r.rows[0])}
async function update(id,payload){const current=(await getPool().query('SELECT * FROM discount_coupons WHERE id=$1',[id])).rows[0];if(!current)return null;const x=normalize(payload,current);const r=await getPool().query(`UPDATE discount_coupons SET code=$2,title=$3,description=$4,discount_type=$5,discount_value=$6,min_order_amount=$7,max_discount_amount=$8,usage_limit=$9,per_user_limit=$10,starts_at=$11,ends_at=$12,applicable_plan_keys=$13,active=$14,updated_at=NOW() WHERE id=$1 RETURNING *`,[id,x.code,x.title,x.description,x.discountType,x.discountValue,x.minOrderAmount,x.maxDiscountAmount,x.usageLimit,x.perUserLimit,x.startsAt,x.endsAt,x.applicablePlanKeys,x.active]);return dto(r.rows[0])}
async function deactivate(id){const r=await getPool().query('UPDATE discount_coupons SET active=FALSE,updated_at=NOW() WHERE id=$1 RETURNING id',[id]);return !!r.rowCount}
async function validate(code,userId,subtotal,items,db=getPool()){
 const normalized=normalizeCode(code);if(!normalized)return {discountAmount:0,coupon:null};
 const r=await db.query('SELECT * FROM discount_coupons WHERE code=$1 FOR UPDATE',[normalized]);const c=r.rows[0];if(!c||!c.active)throw Error('کد تخفیف معتبر یا فعال نیست');
 const now=Date.now();if(c.starts_at&&new Date(c.starts_at).getTime()>now)throw Error('زمان استفاده از این کوپن هنوز شروع نشده است');if(c.ends_at&&new Date(c.ends_at).getTime()<now)throw Error('اعتبار این کوپن به پایان رسیده است');
 const amount=Number(subtotal||0);if(amount<Number(c.min_order_amount||0))throw Error('مبلغ سفارش به حداقل مبلغ لازم برای این کوپن نمی‌رسد');
 const keys=(items||[]).map(x=>String(x.planKey||''));if(c.applicable_plan_keys?.length&&!keys.some(k=>c.applicable_plan_keys.includes(k)))throw Error('این کوپن برای پلن‌های سبد خرید شما قابل استفاده نیست');
 const used=await db.query(`SELECT COUNT(*)::int AS n FROM coupon_redemptions r JOIN orders o ON o.id=r.order_id WHERE r.coupon_id=$1 AND (r.status='redeemed' OR (r.status='reserved' AND o.status='pending_payment' AND (o.payment_due_at IS NULL OR o.payment_due_at>NOW())))`,[c.id]);
 if(c.usage_limit!=null&&Number(used.rows[0].n)>=Number(c.usage_limit))throw Error('ظرفیت استفاده از این کوپن تکمیل شده است');
 const personal=await db.query(`SELECT COUNT(*)::int AS n FROM coupon_redemptions r JOIN orders o ON o.id=r.order_id WHERE r.coupon_id=$1 AND r.user_id=$2 AND (r.status='redeemed' OR (r.status='reserved' AND o.status='pending_payment' AND (o.payment_due_at IS NULL OR o.payment_due_at>NOW())))`,[c.id,userId]);
 if(Number(personal.rows[0].n)>=Number(c.per_user_limit))throw Error('سقف استفاده شما از این کوپن تکمیل شده است');
 let discount=c.discount_type==='percent'?Math.round(amount*Number(c.discount_value)/100):Number(c.discount_value);
 if(c.max_discount_amount!=null)discount=Math.min(discount,Number(c.max_discount_amount));
 discount=Math.max(0,Math.min(amount,discount));
 return {discountAmount:discount,coupon:{id:c.id,code:c.code,title:c.title,discountAmount:discount}};
}
async function report(){const r=await getPool().query(`SELECT c.id,c.code,c.title,c.discount_type,c.discount_value,COUNT(r.id) FILTER(WHERE r.status='redeemed')::int AS redemptions,COALESCE(SUM(r.discount_amount) FILTER(WHERE r.status='redeemed'),0)::numeric AS total_discount FROM discount_coupons c LEFT JOIN coupon_redemptions r ON r.coupon_id=c.id GROUP BY c.id ORDER BY redemptions DESC,c.created_at DESC`);return r.rows.map(x=>({...x,discountValue:Number(x.discount_value),redemptions:Number(x.redemptions),totalDiscount:Number(x.total_discount)}))}
module.exports={normalizeCode,normalize, list,create,update,deactivate,validate,report};
