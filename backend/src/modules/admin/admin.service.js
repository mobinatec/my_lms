const learning=require('../learning/learning.service');const contentStore=require('../../db/contentStore');const auth=require('../auth/auth.service');const analytics=require('../analytics/analytics.service');const subscriptions=require('../subscriptions/subscriptions.service');const siteSettings=require('../siteSettings/siteSettings.service');
const {getPool}=require('../../infra/database');
const portfolio={all:()=>contentStore.all('portfolio'),create:x=>contentStore.save('portfolio',{...x,id:x.id||`p_${Date.now()}`}),update:async(id,x)=>{const old=await contentStore.get('portfolio',id);return old?contentStore.save('portfolio',{...old,...x,id}):null},remove:id=>contentStore.remove('portfolio',id)};
const team={all:()=>contentStore.all('team'),create:x=>contentStore.save('team',{...x,id:x.id||`t_${Date.now()}`}),update:async(id,x)=>{const old=await contentStore.get('team',id);return old?contentStore.save('team',{...old,...x,id}):null},remove:id=>contentStore.remove('team',id)};
const services={all:()=>contentStore.all('services'),create:x=>contentStore.save('services',{...x,id:x.id||`s_${Date.now()}`}),update:async(id,x)=>{const old=await contentStore.get('services',id);return old?contentStore.save('services',{...old,...x,id}):null},remove:id=>contentStore.remove('services',id)};
const blog={all:()=>contentStore.all('blog'),create:x=>contentStore.save('blog',{...x,id:x.id||`b_${Date.now()}`}),update:async(id,x)=>{const old=await contentStore.get('blog',id);return old?contentStore.save('blog',{...old,...x,id}):null},remove:id=>contentStore.remove('blog',id)};
const pages={
 all:()=>contentStore.all('pages'),
 get:slug=>contentStore.get('pages',slug),
 save:async(x,oldSlug)=>{
  const slug=String(x.slug||x.id||'').trim().toLowerCase();
  if(!/^[a-z0-9-]{2,100}$/.test(slug))throw new Error('شناسه صفحه معتبر نیست');
  if(!String(x.title||'').trim())throw new Error('عنوان صفحه الزامی است');
  const existing=await contentStore.get('pages',slug);
  if(existing&&oldSlug&&oldSlug!==slug)throw new Error('این نشانی قبلاً برای صفحه دیگری ثبت شده است');
  const safePath=value=>!value||(String(value).startsWith('/')&&!String(value).startsWith('//'))||/^https:\/\//i.test(String(value));
  if(!safePath(x.ctaUrl)||!safePath(x.heroPrimaryUrl)||!safePath(x.heroSecondaryUrl))throw new Error('آدرس دکمه‌ها باید مسیر داخلی یا نشانی HTTPS باشد');
  if(x.canonicalPath&&(!String(x.canonicalPath).startsWith('/')||String(x.canonicalPath).startsWith('//')))throw new Error('مسیر Canonical باید یک مسیر داخلی سایت باشد');
  for(const key of ['heroImage','ogImage'])if(!safePath(x[key]))throw new Error('نشانی تصویر باید مسیر داخلی یا HTTPS باشد');
  if(Array.isArray(x.related)&&x.related.some(item=>!safePath(item?.to)))throw new Error('لینک مرتبط باید مسیر داخلی یا HTTPS باشد');
  for(const key of ['benefits','deliverables','process','faqs','related','trustPoints'])if(Array.isArray(x[key])&&x[key].length>40)throw new Error('تعداد موارد هر بخش نمی‌تواند بیشتر از ۴۰ باشد');
  const saved=await contentStore.save('pages',{...x,id:slug,slug});
  if(oldSlug&&oldSlug!==slug&&await contentStore.get('pages',oldSlug))await contentStore.remove('pages',oldSlug);
  await analytics.log({role:'admin',action:'cms_page_saved',entity:'page',entityId:slug,meta:{published:Boolean(x.published),oldSlug:oldSlug||null}});
  return saved;
 },
 remove:async slug=>{
  const old=await contentStore.get('pages',slug);
  if(!old)return null;
  const saved=await contentStore.save('pages',{...old,status:'draft',published:false,id:String(slug)});
  await analytics.log({role:'admin',action:'cms_page_unpublished',entity:'page',entityId:String(slug)});
  return saved;
 }
};
async function permissions(){const r=await getPool().query('SELECT key,title,category,description,is_system AS system FROM permissions ORDER BY category,key');return r.rows}
async function roles(){const r=await getPool().query(`SELECT r.key,r.title,r.is_system AS system,CASE WHEN r.permissions @> '["*"]'::jsonb THEN r.permissions ELSE COALESCE(jsonb_agg(rp.permission_key) FILTER (WHERE rp.permission_key IS NOT NULL),'[]'::jsonb) END AS permissions FROM roles r LEFT JOIN role_permissions rp ON rp.role_key=r.key GROUP BY r.key,r.title,r.is_system,r.permissions ORDER BY r.key`);return r.rows}
async function createRole(x){if(!x.key||!x.title)throw Error('کلید و عنوان نقش الزامی است');const keys=[...new Set((x.permissions||[]).filter(Boolean))];const client=await getPool().connect();try{await client.query('BEGIN');const r=await client.query(`INSERT INTO roles(key,title,permissions,is_system) VALUES($1,$2,$3::jsonb,FALSE) RETURNING key,title,is_system AS system`,[x.key,x.title,JSON.stringify(keys)]);for(const key of keys) await client.query('INSERT INTO role_permissions(role_key,permission_key) VALUES($1,$2) ON CONFLICT DO NOTHING',[x.key,key]);await client.query('COMMIT');const out={...r.rows[0],permissions:keys};await analytics.log({role:'admin',action:'role_created',entity:'role',entityId:x.key,meta:{title:x.title,permissions:keys}});return out}catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}}
async function updateRole(key,x){const keys=x.permissions?([...new Set(x.permissions.filter(Boolean))]):null;const client=await getPool().connect();try{await client.query('BEGIN');const r=await client.query(`UPDATE roles SET title=COALESCE($2,title),permissions=COALESCE($3::jsonb,permissions),updated_at=NOW() WHERE key=$1 RETURNING key,title,is_system AS system`,[key,x.title,keys?JSON.stringify(keys):null]);if(!r.rowCount){await client.query('ROLLBACK');return null}if(keys){await client.query('DELETE FROM role_permissions WHERE role_key=$1',[key]);for(const permissionKey of keys) await client.query('INSERT INTO role_permissions(role_key,permission_key) VALUES($1,$2) ON CONFLICT DO NOTHING',[key,permissionKey])}await client.query('COMMIT');const out={...r.rows[0],permissions:keys||[]};await analytics.log({role:'admin',action:'role_updated',entity:'role',entityId:key,meta:{title:out.title,permissions:out.permissions}});return out}catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}}
async function deleteRole(key){const r=await getPool().query('DELETE FROM roles WHERE key=$1 AND is_system=FALSE RETURNING key',[key]);if(r.rowCount)await analytics.log({role:'admin',action:'role_deleted',entity:'role',entityId:key});return r.rowCount>0}
async function dashboard(){const [c,po,te,co,users,enrollments,messages]=await Promise.all([contacts(),portfolio.all(),team.all(),require('../courses/courses.service').getAll(),auth.all(),learning.allEnrollments(),learning.messages()]);return{portfolio:po.length,team:te.length,contacts:c.length,courses:co.length,users:users.length,enrollments:enrollments.length,messages:messages.length,recentContacts:c.slice(0,5)}}
async function contacts(){return require('../contact/contact.service').loadAll()} async function analyticsStats(){return analytics.stats()} async function auditLogs(){return analytics.logs()} async function subscriptionsAll(){return subscriptions.all()}
async function ordersAll(){return subscriptions.allOrders()}
async function updateOrderStatus(id,payload){if(payload.status==='paid')return subscriptions.markOrderPaid(id,payload.referenceId||null);throw Error('این نسخه فقط پرداخت سفارش را از طریق وضعیت paid نهایی می‌کند')}
async function subscriptionsPlans(){return subscriptions.adminCoursePlans()}
async function membershipPlans(){return subscriptions.adminMembershipPlans()}
async function createMembershipPlan(payload){return subscriptions.createMembershipPlan(payload)}
async function updateMembershipPlan(key,payload){return subscriptions.updateMembershipPlan(key,payload)}
async function deactivateMembershipPlan(key){return subscriptions.deactivateMembershipPlan(key)}
function updatePlan(courseId,key,payload){return subscriptions.updatePlan(courseId,key,payload)}
function createPlan(courseId,payload){return subscriptions.createPlan(courseId,payload)}
function deletePlan(courseId,key){return subscriptions.deletePlan(courseId,key)}
async function reviews(){return await learning.allReviews()}
async function updateReview(id,payload){return learning.updateReview(id,payload)}
async function enrollmentDetails(){const users=await auth.all();return Promise.all((await learning.allEnrollments()).map(async e=>({...e,user:users.find(u=>u.id===e.userId)?(()=>{const u=users.find(u=>u.id===e.userId);return {id:u.id,name:u.name,email:u.email,role:u.role}})():null,course:await learning.course(e.courseId)})))}
async function createUser(payload){return auth.createAdminUser(payload)}
async function updateUser(id,payload){return auth.updateAdminUser(id,payload)}
module.exports={siteSettings,portfolio,team,services,blog,pages,contacts,dashboard,learning,users:()=>auth.all(),analyticsStats,auditLogs,subscriptionsAll,ordersAll,updateOrderStatus,subscriptionsPlans,membershipPlans,createMembershipPlan,updateMembershipPlan,deactivateMembershipPlan,updatePlan,createPlan,deletePlan,enrollmentDetails,reviews,updateReview,permissions,roles,createRole,updateRole,deleteRole,createUser,updateUser};
