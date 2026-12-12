const {getPool}=require('../../infra/database'); const analytics=require('../analytics/analytics.service');
async function list(){const r=await getPool().query(`SELECT c.*,u.username AS owner_username,cu.username AS username,(SELECT COUNT(*) FROM tickets t WHERE t.contact_id=c.id)::int AS ticket_count,(SELECT COUNT(*) FROM crm_activities a WHERE a.contact_id=c.id)::int AS activity_count FROM crm_contacts c LEFT JOIN users u ON u.id=c.owner_id LEFT JOIN users cu ON cu.id=c.user_id ORDER BY c.updated_at DESC`);return r.rows}
async function resolveUser(id){if(!id)return null;const r=await getPool().query('SELECT id FROM users WHERE id::text=$1 OR legacy_id=$1 LIMIT 1',[id]);return r.rows[0]?.id||null}
async function create(x,admin){
 const pool=getPool();const owner=await resolveUser(x.ownerId);let userId=null;
 if(String(x.type||'lead')==='customer'){
  const username=String(x.username||'').trim().toLowerCase(),password=String(x.password||'');
  if(username.length<3)throw Object.assign(new Error('برای مشتری، نام کاربری حداقل ۳ کاراکتر لازم است.'),{status:422});
  if(password.length<8)throw Object.assign(new Error('برای مشتری، رمز عبور حداقل ۸ کاراکتر لازم است.'),{status:422});
  if(!String(x.email||'').trim())throw Object.assign(new Error('برای ایجاد حساب مشتری، ایمیل الزامی است.'),{status:422});
  const exists=await pool.query('SELECT 1 FROM users WHERE LOWER(username)=LOWER($1) OR LOWER(email)=LOWER($2) LIMIT 1',[username,String(x.email).trim().toLowerCase()]);
  if(exists.rowCount)throw Object.assign(new Error('نام کاربری یا ایمیل مشتری قبلاً استفاده شده است.'),{status:409});
  const auth=require('../auth/auth.service');const crypto=require('crypto');
  const ur=await pool.query(`INSERT INTO users(legacy_id,username,email,name,phone,password_hash,role_key,permissions,status,profile) VALUES($1,$2,$3,$4,$5,$6,'user',$7::jsonb,'active','{}'::jsonb) RETURNING id`,[`u_${crypto.randomUUID()}`,username,String(x.email).trim().toLowerCase(),x.name,String(x.phone||''),auth.hashPassword(password),JSON.stringify(['profile.edit','courses.view'])]);
  userId=ur.rows[0].id;
 }
 const r=await pool.query(`INSERT INTO crm_contacts(name,company,email,phone,type,status,source,owner_id,user_id,tags,notes) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11) RETURNING *`,[x.name,x.company||'',x.email||'',x.phone||'',x.type||'lead',x.status||'new',x.source||'',owner,userId,JSON.stringify(x.tags||[]),x.notes||'']);
 await analytics.log({role:'admin',action:'crm_contact_created',entity:'crm_contact',entityId:r.rows[0].id,meta:{by:admin?.id,userId}});return r.rows[0]}
async function update(id,x,admin){
 const pool=getPool();const current=(await pool.query('SELECT * FROM crm_contacts WHERE id=$1',[id])).rows[0];if(!current)return null;const owner=await resolveUser(x.ownerId);let userId=current.user_id||null;
 if(String(x.type||current.type)==='customer'){
  const username=String(x.username??'').trim().toLowerCase(),password=String(x.password||'');
  if(username.length<3)throw Object.assign(new Error('برای مشتری، نام کاربری حداقل ۳ کاراکتر لازم است.'),{status:422});
  if(password&&password.length<8)throw Object.assign(new Error('رمز عبور جدید مشتری باید حداقل ۸ کاراکتر باشد.'),{status:422});
  if(!userId){
   if(!password)throw Object.assign(new Error('برای مشتری جدید باید رمز عبور تعیین شود.'),{status:422});
   if(!String(x.email||current.email||'').trim())throw Object.assign(new Error('برای ایجاد حساب مشتری، ایمیل الزامی است.'),{status:422});
   const exists=await pool.query('SELECT 1 FROM users WHERE LOWER(username)=LOWER($1) OR LOWER(email)=LOWER($2) LIMIT 1',[username,String(x.email||current.email).trim().toLowerCase()]);
   if(exists.rowCount)throw Object.assign(new Error('نام کاربری یا ایمیل مشتری قبلاً استفاده شده است.'),{status:409});
   const auth=require('../auth/auth.service');const crypto=require('crypto');const ur=await pool.query(`INSERT INTO users(legacy_id,username,email,name,phone,password_hash,role_key,permissions,status,profile) VALUES($1,$2,$3,$4,$5,$6,'user',$7::jsonb,'active','{}'::jsonb) RETURNING id`,[`u_${crypto.randomUUID()}`,username,String(x.email||current.email).trim().toLowerCase(),x.name,String(x.phone||current.phone||''),auth.hashPassword(password),JSON.stringify(['profile.edit','courses.view'])]);userId=ur.rows[0].id;
  }else{
   const dup=await pool.query('SELECT 1 FROM users WHERE LOWER(username)=LOWER($1) AND id<>$2 LIMIT 1',[username,userId]);if(dup.rowCount)throw Object.assign(new Error('این نام کاربری مشتری قبلاً استفاده شده است.'),{status:409});
   const auth=require('../auth/auth.service');await pool.query(`UPDATE users SET username=$1,email=$2,name=$3,phone=$4,password_hash=CASE WHEN $5='' THEN password_hash ELSE $6 END,updated_at=NOW() WHERE id=$7`,[username,String(x.email||current.email||'').trim().toLowerCase(),x.name,String(x.phone||current.phone||''),password,password?auth.hashPassword(password):'',userId]);
  }
 }
 const r=await pool.query(`UPDATE crm_contacts SET name=$1,company=$2,email=$3,phone=$4,type=$5,status=$6,source=$7,owner_id=$8,user_id=$9,tags=$10::jsonb,notes=$11,updated_at=NOW() WHERE id=$12 RETURNING *`,[x.name,x.company||'',x.email||'',x.phone||'',x.type||'lead',x.status||'new',x.source||'',owner,userId,JSON.stringify(x.tags||[]),x.notes||'',id]);return r.rows[0]||null}
async function remove(id){return (await getPool().query('DELETE FROM crm_contacts WHERE id=$1',[id])).rowCount>0}
async function activities(contactId){return (await getPool().query(`SELECT a.*,u.username AS author FROM crm_activities a LEFT JOIN users u ON u.id=a.created_by WHERE a.contact_id=$1 ORDER BY a.created_at DESC`,[contactId])).rows}
async function dashboard(){
 const db=getPool();
 const [tot,types,statuses,owners,acts,openTickets]=await Promise.all([
  db.query(`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE type='lead')::int AS leads,COUNT(*) FILTER(WHERE type='customer')::int AS customers,COUNT(*) FILTER(WHERE type='partner')::int AS partners,COUNT(*) FILTER(WHERE created_at>=NOW()-INTERVAL '30 days')::int AS new_30d FROM crm_contacts`),
  db.query(`SELECT type,COUNT(*)::int AS count FROM crm_contacts GROUP BY type ORDER BY count DESC`),
  db.query(`SELECT status,COUNT(*)::int AS count FROM crm_contacts GROUP BY status ORDER BY count DESC`),
  db.query(`SELECT COALESCE(u.username,'تعیین نشده') AS owner,COUNT(*)::int AS count FROM crm_contacts c LEFT JOIN users u ON u.id=c.owner_id GROUP BY u.username ORDER BY count DESC LIMIT 8`),
  db.query(`SELECT type,COUNT(*)::int AS count FROM crm_activities WHERE created_at>=NOW()-INTERVAL '30 days' GROUP BY type ORDER BY count DESC`),
  db.query(`SELECT COUNT(*)::int AS count FROM tickets WHERE status NOT IN ('closed','resolved')`)
 ]);
 return {summary:tot.rows[0],types:types.rows,statuses:statuses.rows,owners:owners.rows,activities:acts.rows,openTickets:openTickets.rows[0]?.count||0};
}
async function timeline(contactId){
 const db=getPool();
 const [a,t,d,k]=await Promise.all([
  db.query(`SELECT a.id,a.type,a.subject,a.body,a.due_at,a.completed_at,a.created_at,u.username AS author,'activity' AS source FROM crm_activities a LEFT JOIN users u ON u.id=a.created_by WHERE a.contact_id=$1`,[contactId]),
  db.query(`SELECT t.id,'ticket' AS source,t.subject,t.description AS body,t.status,t.priority,t.created_at,NULL::timestamptz AS due_at,NULL::timestamptz AS completed_at,u.username AS author FROM tickets t LEFT JOIN users u ON u.id=t.assignee_id WHERE t.contact_id=$1`,[contactId]),
  db.query(`SELECT id,'deal' AS source,title AS subject,('مبلغ: '||amount::text||' '||currency||' · مرحله: '||stage) AS body,stage AS status,created_at,NULL::timestamptz AS due_at,NULL::timestamptz AS completed_at,NULL::text AS author FROM crm_deals WHERE contact_id=$1`,[contactId]),
  db.query(`SELECT id,'contract' AS source,title AS subject,('مبلغ: '||amount::text||' '||currency||' · وضعیت: '||status) AS body,status,created_at,NULL::timestamptz AS due_at,NULL::timestamptz AS completed_at,NULL::text AS author FROM contracts WHERE contact_id=$1`,[contactId])
 ]);
 return [...a.rows,...t.rows,...d.rows,...k.rows].sort((x,y)=>new Date(y.created_at)-new Date(x.created_at));
}
async function addActivity(contactId,x,admin){return (await getPool().query(`INSERT INTO crm_activities(contact_id,type,subject,body,due_at,created_by) VALUES($1,$2,$3,$4,$5,$6) RETURNING *`,[contactId,x.type||'note',x.subject||'',x.body||'',x.dueAt||null,admin?.id&&admin.id!=='admin-token'?admin.id:null])).rows[0]}

async function listDeals(filters={}) {
 const values=[]; const where=[];
 if(filters.stage&&filters.stage!=='all'){values.push(filters.stage);where.push('d.stage=
 if(filters.owner&&filters.owner!=='all'){values.push(filters.owner);where.push('d.owner_id::text=
 const r=await getPool().query(`SELECT d.*,c.name AS contact_name,c.company,u.username AS owner_username FROM crm_deals d JOIN crm_contacts c ON c.id=d.contact_id LEFT JOIN users u ON u.id=d.owner_id ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY d.updated_at DESC`,values);
 return r.rows;
}
async function createDeal(x,admin){
 if(!x.contactId||!String(x.title||'').trim())throw Object.assign(new Error('انتخاب مشتری و عنوان فرصت فروش الزامی است.'),{status:422});
 const amount=Number(x.amount||0),probability=Number(x.probability??20);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=await resolveUser(x.ownerId);
 const r=await getPool().query(`INSERT INTO crm_deals(contact_id,title,amount,currency,stage,probability,expected_close_date,owner_id,source,notes,created_by)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
 [x.contactId,String(x.title).trim(),amount,x.currency||'تومان',x.stage||'qualification',probability,x.expectedCloseDate||null,owner,x.source||'',x.notes||'',admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 await analytics.log({role:'admin',action:'crm_deal_created',entity:'crm_deal',entityId:r.rows[0].id,meta:{title:x.title,amount}});
 return r.rows[0];
}
async function updateDeal(id,x,admin){
 const current=(await getPool().query('SELECT * FROM crm_deals WHERE id=$1',[id])).rows[0];if(!current)return null;
 const amount=Number(x.amount??current.amount),probability=Number(x.probability??current.probability);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=Object.prototype.hasOwnProperty.call(x,'ownerId')?await resolveUser(x.ownerId):current.owner_id;
 const stage=x.stage||current.stage;
 const r=await getPool().query(`UPDATE crm_deals SET title=$1,amount=$2,currency=$3,stage=$4,probability=$5,expected_close_date=$6,owner_id=$7,source=$8,notes=$9,lost_reason=$10,won_at=CASE WHEN $4='won' THEN COALESCE(won_at,NOW()) WHEN $4<>'won' THEN NULL ELSE won_at END,updated_at=NOW() WHERE id=$11 RETURNING *`,
 [x.title||current.title,amount,x.currency||current.currency,stage,probability,Object.prototype.hasOwnProperty.call(x,'expectedCloseDate')?(x.expectedCloseDate||null):current.expected_close_date,owner,x.source??current.source,x.notes??current.notes,x.lostReason??current.lost_reason,id]);
 await analytics.log({role:'admin',action:'crm_deal_updated',entity:'crm_deal',entityId:id,meta:{stage}});
 return r.rows[0];
}
async function deleteDeal(id){return (await getPool().query('DELETE FROM crm_deals WHERE id=$1',[id])).rowCount>0}
async function listTasks(filters={}){
 const values=[];const where=[];
 if(filters.status&&filters.status!=='all'){values.push(filters.status);where.push('t.status=
 if(filters.assignee&&filters.assignee!=='all'){values.push(filters.assignee);where.push('t.assigned_to::text=
 const r=await getPool().query(`SELECT t.*,c.name AS contact_name,d.title AS deal_title,u.username AS assignee_username FROM crm_tasks t LEFT JOIN crm_contacts c ON c.id=t.contact_id LEFT JOIN crm_deals d ON d.id=t.deal_id LEFT JOIN users u ON u.id=t.assigned_to ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY CASE WHEN t.status='open' THEN 0 ELSE 1 END,t.due_at NULLS LAST,t.created_at DESC`,values);
 return r.rows;
}
async function createTask(x,admin){
 if(!String(x.title||'').trim()||(!x.contactId&&!x.dealId))throw Object.assign(new Error('عنوان وظیفه و اتصال آن به مشتری یا فرصت فروش الزامی است.'),{status:422});
 const assigned=await resolveUser(x.assignedTo);
 const r=await getPool().query(`INSERT INTO crm_tasks(contact_id,deal_id,title,description,task_type,priority,due_at,assigned_to,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
 [x.contactId||null,x.dealId||null,String(x.title).trim(),x.description||'',x.taskType||'followup',x.priority||'normal',x.dueAt||null,assigned,admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 if(x.contactId)await addActivity(x.contactId,{type:'task',subject:x.title,body:x.description||'',dueAt:x.dueAt||null},admin);
 return r.rows[0];
}
async function updateTask(id,x){
 const current=(await getPool().query('SELECT * FROM crm_tasks WHERE id=$1',[id])).rows[0];if(!current)return null;
 const assigned=Object.prototype.hasOwnProperty.call(x,'assignedTo')?await resolveUser(x.assignedTo):current.assigned_to;
 const status=x.status||current.status;
 const r=await getPool().query(`UPDATE crm_tasks SET title=$1,description=$2,task_type=$3,priority=$4,due_at=$5,assigned_to=$6,status=$7,completed_at=CASE WHEN $7='completed' THEN COALESCE(completed_at,NOW()) ELSE NULL END,updated_at=NOW() WHERE id=$8 RETURNING *`,
 [x.title||current.title,x.description??current.description,x.taskType||current.task_type,x.priority||current.priority,Object.prototype.hasOwnProperty.call(x,'dueAt')?(x.dueAt||null):current.due_at,assigned,status,id]);
 return r.rows[0];
}
async function deleteTask(id){return (await getPool().query('DELETE FROM crm_tasks WHERE id=$1',[id])).rowCount>0}
async function salesDashboard(){
 const db=getPool();
 const [stages,totals,tasks,monthly]=await Promise.all([
  db.query(`SELECT stage,COUNT(*)::int AS count,COALESCE(SUM(amount),0)::numeric AS amount,COALESCE(SUM(amount*probability/100),0)::numeric AS weighted FROM crm_deals GROUP BY stage ORDER BY stage`),
  db.query(`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE stage NOT IN ('won','lost'))::int AS open,COUNT(*) FILTER(WHERE stage='won')::int AS won,COUNT(*) FILTER(WHERE stage='lost')::int AS lost,COALESCE(SUM(amount) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS pipeline_value,COALESCE(SUM(amount) FILTER(WHERE stage='won' AND won_at>=date_trunc('month',NOW())),0)::numeric AS won_this_month,COALESCE(SUM(amount*probability/100) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS weighted_pipeline FROM crm_deals`),
  db.query(`SELECT COUNT(*) FILTER(WHERE status='open')::int AS open,COUNT(*) FILTER(WHERE status='open' AND due_at<NOW())::int AS overdue,COUNT(*) FILTER(WHERE status='completed' AND completed_at>=date_trunc('month',NOW()))::int AS completed_this_month FROM crm_tasks`),
  db.query(`SELECT date_trunc('month',won_at)::date AS month,COUNT(*)::int AS deals,COALESCE(SUM(amount),0)::numeric AS revenue FROM crm_deals WHERE stage='won' AND won_at>=NOW()-INTERVAL '6 months' GROUP BY 1 ORDER BY 1`)
 ]);
 return {stages:stages.rows,totals:totals.rows[0],tasks:tasks.rows[0],monthly:monthly.rows};
}

module.exports={list,create,update,remove,activities,addActivity,dashboard,timeline,listDeals,createDeal,updateDeal,deleteDeal,listTasks,createTask,updateTask,deleteTask,salesDashboard};
+values.length)}
 if(filters.owner&&filters.owner!=='all'){values.push(filters.owner);where.push(`d.owner_id::text=${values.length}`)}
 const r=await getPool().query(`SELECT d.*,c.name AS contact_name,c.company,u.username AS owner_username FROM crm_deals d JOIN crm_contacts c ON c.id=d.contact_id LEFT JOIN users u ON u.id=d.owner_id ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY d.updated_at DESC`,values);
 return r.rows;
}
async function createDeal(x,admin){
 if(!x.contactId||!String(x.title||'').trim())throw Object.assign(new Error('انتخاب مشتری و عنوان فرصت فروش الزامی است.'),{status:422});
 const amount=Number(x.amount||0),probability=Number(x.probability??20);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=await resolveUser(x.ownerId);
 const r=await getPool().query(`INSERT INTO crm_deals(contact_id,title,amount,currency,stage,probability,expected_close_date,owner_id,source,notes,created_by)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
 [x.contactId,String(x.title).trim(),amount,x.currency||'تومان',x.stage||'qualification',probability,x.expectedCloseDate||null,owner,x.source||'',x.notes||'',admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 await analytics.log({role:'admin',action:'crm_deal_created',entity:'crm_deal',entityId:r.rows[0].id,meta:{title:x.title,amount}});
 return r.rows[0];
}
async function updateDeal(id,x,admin){
 const current=(await getPool().query('SELECT * FROM crm_deals WHERE id=$1',[id])).rows[0];if(!current)return null;
 const amount=Number(x.amount??current.amount),probability=Number(x.probability??current.probability);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=Object.prototype.hasOwnProperty.call(x,'ownerId')?await resolveUser(x.ownerId):current.owner_id;
 const stage=x.stage||current.stage;
 const r=await getPool().query(`UPDATE crm_deals SET title=$1,amount=$2,currency=$3,stage=$4,probability=$5,expected_close_date=$6,owner_id=$7,source=$8,notes=$9,lost_reason=$10,won_at=CASE WHEN $4='won' THEN COALESCE(won_at,NOW()) WHEN $4<>'won' THEN NULL ELSE won_at END,updated_at=NOW() WHERE id=$11 RETURNING *`,
 [x.title||current.title,amount,x.currency||current.currency,stage,probability,Object.prototype.hasOwnProperty.call(x,'expectedCloseDate')?(x.expectedCloseDate||null):current.expected_close_date,owner,x.source??current.source,x.notes??current.notes,x.lostReason??current.lost_reason,id]);
 await analytics.log({role:'admin',action:'crm_deal_updated',entity:'crm_deal',entityId:id,meta:{stage}});
 return r.rows[0];
}
async function deleteDeal(id){return (await getPool().query('DELETE FROM crm_deals WHERE id=$1',[id])).rowCount>0}
async function listTasks(filters={}){
 const values=[];const where=[];
 if(filters.status&&filters.status!=='all'){values.push(filters.status);where.push(`t.status=${values.length}`)}
 if(filters.assignee&&filters.assignee!=='all'){values.push(filters.assignee);where.push(`t.assigned_to::text=${values.length}`)}
 const r=await getPool().query(`SELECT t.*,c.name AS contact_name,d.title AS deal_title,u.username AS assignee_username FROM crm_tasks t LEFT JOIN crm_contacts c ON c.id=t.contact_id LEFT JOIN crm_deals d ON d.id=t.deal_id LEFT JOIN users u ON u.id=t.assigned_to ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY CASE WHEN t.status='open' THEN 0 ELSE 1 END,t.due_at NULLS LAST,t.created_at DESC`,values);
 return r.rows;
}
async function createTask(x,admin){
 if(!String(x.title||'').trim()||(!x.contactId&&!x.dealId))throw Object.assign(new Error('عنوان وظیفه و اتصال آن به مشتری یا فرصت فروش الزامی است.'),{status:422});
 const assigned=await resolveUser(x.assignedTo);
 const r=await getPool().query(`INSERT INTO crm_tasks(contact_id,deal_id,title,description,task_type,priority,due_at,assigned_to,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
 [x.contactId||null,x.dealId||null,String(x.title).trim(),x.description||'',x.taskType||'followup',x.priority||'normal',x.dueAt||null,assigned,admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 if(x.contactId)await addActivity(x.contactId,{type:'task',subject:x.title,body:x.description||'',dueAt:x.dueAt||null},admin);
 return r.rows[0];
}
async function updateTask(id,x){
 const current=(await getPool().query('SELECT * FROM crm_tasks WHERE id=$1',[id])).rows[0];if(!current)return null;
 const assigned=Object.prototype.hasOwnProperty.call(x,'assignedTo')?await resolveUser(x.assignedTo):current.assigned_to;
 const status=x.status||current.status;
 const r=await getPool().query(`UPDATE crm_tasks SET title=$1,description=$2,task_type=$3,priority=$4,due_at=$5,assigned_to=$6,status=$7,completed_at=CASE WHEN $7='completed' THEN COALESCE(completed_at,NOW()) ELSE NULL END,updated_at=NOW() WHERE id=$8 RETURNING *`,
 [x.title||current.title,x.description??current.description,x.taskType||current.task_type,x.priority||current.priority,Object.prototype.hasOwnProperty.call(x,'dueAt')?(x.dueAt||null):current.due_at,assigned,status,id]);
 return r.rows[0];
}
async function deleteTask(id){return (await getPool().query('DELETE FROM crm_tasks WHERE id=$1',[id])).rowCount>0}
async function salesDashboard(){
 const db=getPool();
 const [stages,totals,tasks,monthly]=await Promise.all([
  db.query(`SELECT stage,COUNT(*)::int AS count,COALESCE(SUM(amount),0)::numeric AS amount,COALESCE(SUM(amount*probability/100),0)::numeric AS weighted FROM crm_deals GROUP BY stage ORDER BY stage`),
  db.query(`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE stage NOT IN ('won','lost'))::int AS open,COUNT(*) FILTER(WHERE stage='won')::int AS won,COUNT(*) FILTER(WHERE stage='lost')::int AS lost,COALESCE(SUM(amount) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS pipeline_value,COALESCE(SUM(amount) FILTER(WHERE stage='won' AND won_at>=date_trunc('month',NOW())),0)::numeric AS won_this_month,COALESCE(SUM(amount*probability/100) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS weighted_pipeline FROM crm_deals`),
  db.query(`SELECT COUNT(*) FILTER(WHERE status='open')::int AS open,COUNT(*) FILTER(WHERE status='open' AND due_at<NOW())::int AS overdue,COUNT(*) FILTER(WHERE status='completed' AND completed_at>=date_trunc('month',NOW()))::int AS completed_this_month FROM crm_tasks`),
  db.query(`SELECT date_trunc('month',won_at)::date AS month,COUNT(*)::int AS deals,COALESCE(SUM(amount),0)::numeric AS revenue FROM crm_deals WHERE stage='won' AND won_at>=NOW()-INTERVAL '6 months' GROUP BY 1 ORDER BY 1`)
 ]);
 return {stages:stages.rows,totals:totals.rows[0],tasks:tasks.rows[0],monthly:monthly.rows};
}

module.exports={list,create,update,remove,activities,addActivity,dashboard,timeline,listDeals,createDeal,updateDeal,deleteDeal,listTasks,createTask,updateTask,deleteTask,salesDashboard};
+values.length)}
 const r=await getPool().query(`SELECT d.*,c.name AS contact_name,c.company,u.username AS owner_username FROM crm_deals d JOIN crm_contacts c ON c.id=d.contact_id LEFT JOIN users u ON u.id=d.owner_id ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY d.updated_at DESC`,values);
 return r.rows;
}
async function createDeal(x,admin){
 if(!x.contactId||!String(x.title||'').trim())throw Object.assign(new Error('انتخاب مشتری و عنوان فرصت فروش الزامی است.'),{status:422});
 const amount=Number(x.amount||0),probability=Number(x.probability??20);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=await resolveUser(x.ownerId);
 const r=await getPool().query(`INSERT INTO crm_deals(contact_id,title,amount,currency,stage,probability,expected_close_date,owner_id,source,notes,created_by)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
 [x.contactId,String(x.title).trim(),amount,x.currency||'تومان',x.stage||'qualification',probability,x.expectedCloseDate||null,owner,x.source||'',x.notes||'',admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 await analytics.log({role:'admin',action:'crm_deal_created',entity:'crm_deal',entityId:r.rows[0].id,meta:{title:x.title,amount}});
 return r.rows[0];
}
async function updateDeal(id,x,admin){
 const current=(await getPool().query('SELECT * FROM crm_deals WHERE id=$1',[id])).rows[0];if(!current)return null;
 const amount=Number(x.amount??current.amount),probability=Number(x.probability??current.probability);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=Object.prototype.hasOwnProperty.call(x,'ownerId')?await resolveUser(x.ownerId):current.owner_id;
 const stage=x.stage||current.stage;
 const r=await getPool().query(`UPDATE crm_deals SET title=$1,amount=$2,currency=$3,stage=$4,probability=$5,expected_close_date=$6,owner_id=$7,source=$8,notes=$9,lost_reason=$10,won_at=CASE WHEN $4='won' THEN COALESCE(won_at,NOW()) WHEN $4<>'won' THEN NULL ELSE won_at END,updated_at=NOW() WHERE id=$11 RETURNING *`,
 [x.title||current.title,amount,x.currency||current.currency,stage,probability,Object.prototype.hasOwnProperty.call(x,'expectedCloseDate')?(x.expectedCloseDate||null):current.expected_close_date,owner,x.source??current.source,x.notes??current.notes,x.lostReason??current.lost_reason,id]);
 await analytics.log({role:'admin',action:'crm_deal_updated',entity:'crm_deal',entityId:id,meta:{stage}});
 return r.rows[0];
}
async function deleteDeal(id){return (await getPool().query('DELETE FROM crm_deals WHERE id=$1',[id])).rowCount>0}
async function listTasks(filters={}){
 const values=[];const where=[];
 if(filters.status&&filters.status!=='all'){values.push(filters.status);where.push(`t.status=${values.length}`)}
 if(filters.assignee&&filters.assignee!=='all'){values.push(filters.assignee);where.push(`t.assigned_to::text=${values.length}`)}
 const r=await getPool().query(`SELECT t.*,c.name AS contact_name,d.title AS deal_title,u.username AS assignee_username FROM crm_tasks t LEFT JOIN crm_contacts c ON c.id=t.contact_id LEFT JOIN crm_deals d ON d.id=t.deal_id LEFT JOIN users u ON u.id=t.assigned_to ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY CASE WHEN t.status='open' THEN 0 ELSE 1 END,t.due_at NULLS LAST,t.created_at DESC`,values);
 return r.rows;
}
async function createTask(x,admin){
 if(!String(x.title||'').trim()||(!x.contactId&&!x.dealId))throw Object.assign(new Error('عنوان وظیفه و اتصال آن به مشتری یا فرصت فروش الزامی است.'),{status:422});
 const assigned=await resolveUser(x.assignedTo);
 const r=await getPool().query(`INSERT INTO crm_tasks(contact_id,deal_id,title,description,task_type,priority,due_at,assigned_to,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
 [x.contactId||null,x.dealId||null,String(x.title).trim(),x.description||'',x.taskType||'followup',x.priority||'normal',x.dueAt||null,assigned,admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 if(x.contactId)await addActivity(x.contactId,{type:'task',subject:x.title,body:x.description||'',dueAt:x.dueAt||null},admin);
 return r.rows[0];
}
async function updateTask(id,x){
 const current=(await getPool().query('SELECT * FROM crm_tasks WHERE id=$1',[id])).rows[0];if(!current)return null;
 const assigned=Object.prototype.hasOwnProperty.call(x,'assignedTo')?await resolveUser(x.assignedTo):current.assigned_to;
 const status=x.status||current.status;
 const r=await getPool().query(`UPDATE crm_tasks SET title=$1,description=$2,task_type=$3,priority=$4,due_at=$5,assigned_to=$6,status=$7,completed_at=CASE WHEN $7='completed' THEN COALESCE(completed_at,NOW()) ELSE NULL END,updated_at=NOW() WHERE id=$8 RETURNING *`,
 [x.title||current.title,x.description??current.description,x.taskType||current.task_type,x.priority||current.priority,Object.prototype.hasOwnProperty.call(x,'dueAt')?(x.dueAt||null):current.due_at,assigned,status,id]);
 return r.rows[0];
}
async function deleteTask(id){return (await getPool().query('DELETE FROM crm_tasks WHERE id=$1',[id])).rowCount>0}
async function salesDashboard(){
 const db=getPool();
 const [stages,totals,tasks,monthly]=await Promise.all([
  db.query(`SELECT stage,COUNT(*)::int AS count,COALESCE(SUM(amount),0)::numeric AS amount,COALESCE(SUM(amount*probability/100),0)::numeric AS weighted FROM crm_deals GROUP BY stage ORDER BY stage`),
  db.query(`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE stage NOT IN ('won','lost'))::int AS open,COUNT(*) FILTER(WHERE stage='won')::int AS won,COUNT(*) FILTER(WHERE stage='lost')::int AS lost,COALESCE(SUM(amount) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS pipeline_value,COALESCE(SUM(amount) FILTER(WHERE stage='won' AND won_at>=date_trunc('month',NOW())),0)::numeric AS won_this_month,COALESCE(SUM(amount*probability/100) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS weighted_pipeline FROM crm_deals`),
  db.query(`SELECT COUNT(*) FILTER(WHERE status='open')::int AS open,COUNT(*) FILTER(WHERE status='open' AND due_at<NOW())::int AS overdue,COUNT(*) FILTER(WHERE status='completed' AND completed_at>=date_trunc('month',NOW()))::int AS completed_this_month FROM crm_tasks`),
  db.query(`SELECT date_trunc('month',won_at)::date AS month,COUNT(*)::int AS deals,COALESCE(SUM(amount),0)::numeric AS revenue FROM crm_deals WHERE stage='won' AND won_at>=NOW()-INTERVAL '6 months' GROUP BY 1 ORDER BY 1`)
 ]);
 return {stages:stages.rows,totals:totals.rows[0],tasks:tasks.rows[0],monthly:monthly.rows};
}

module.exports={list,create,update,remove,activities,addActivity,dashboard,timeline,listDeals,createDeal,updateDeal,deleteDeal,listTasks,createTask,updateTask,deleteTask,salesDashboard};
+values.length)}
 if(filters.owner&&filters.owner!=='all'){values.push(filters.owner);where.push(`d.owner_id::text=${values.length}`)}
 const r=await getPool().query(`SELECT d.*,c.name AS contact_name,c.company,u.username AS owner_username FROM crm_deals d JOIN crm_contacts c ON c.id=d.contact_id LEFT JOIN users u ON u.id=d.owner_id ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY d.updated_at DESC`,values);
 return r.rows;
}
async function createDeal(x,admin){
 if(!x.contactId||!String(x.title||'').trim())throw Object.assign(new Error('انتخاب مشتری و عنوان فرصت فروش الزامی است.'),{status:422});
 const amount=Number(x.amount||0),probability=Number(x.probability??20);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=await resolveUser(x.ownerId);
 const r=await getPool().query(`INSERT INTO crm_deals(contact_id,title,amount,currency,stage,probability,expected_close_date,owner_id,source,notes,created_by)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
 [x.contactId,String(x.title).trim(),amount,x.currency||'تومان',x.stage||'qualification',probability,x.expectedCloseDate||null,owner,x.source||'',x.notes||'',admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 await analytics.log({role:'admin',action:'crm_deal_created',entity:'crm_deal',entityId:r.rows[0].id,meta:{title:x.title,amount}});
 return r.rows[0];
}
async function updateDeal(id,x,admin){
 const current=(await getPool().query('SELECT * FROM crm_deals WHERE id=$1',[id])).rows[0];if(!current)return null;
 const amount=Number(x.amount??current.amount),probability=Number(x.probability??current.probability);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=Object.prototype.hasOwnProperty.call(x,'ownerId')?await resolveUser(x.ownerId):current.owner_id;
 const stage=x.stage||current.stage;
 const r=await getPool().query(`UPDATE crm_deals SET title=$1,amount=$2,currency=$3,stage=$4,probability=$5,expected_close_date=$6,owner_id=$7,source=$8,notes=$9,lost_reason=$10,won_at=CASE WHEN $4='won' THEN COALESCE(won_at,NOW()) WHEN $4<>'won' THEN NULL ELSE won_at END,updated_at=NOW() WHERE id=$11 RETURNING *`,
 [x.title||current.title,amount,x.currency||current.currency,stage,probability,Object.prototype.hasOwnProperty.call(x,'expectedCloseDate')?(x.expectedCloseDate||null):current.expected_close_date,owner,x.source??current.source,x.notes??current.notes,x.lostReason??current.lost_reason,id]);
 await analytics.log({role:'admin',action:'crm_deal_updated',entity:'crm_deal',entityId:id,meta:{stage}});
 return r.rows[0];
}
async function deleteDeal(id){return (await getPool().query('DELETE FROM crm_deals WHERE id=$1',[id])).rowCount>0}
async function listTasks(filters={}){
 const values=[];const where=[];
 if(filters.status&&filters.status!=='all'){values.push(filters.status);where.push(`t.status=${values.length}`)}
 if(filters.assignee&&filters.assignee!=='all'){values.push(filters.assignee);where.push(`t.assigned_to::text=${values.length}`)}
 const r=await getPool().query(`SELECT t.*,c.name AS contact_name,d.title AS deal_title,u.username AS assignee_username FROM crm_tasks t LEFT JOIN crm_contacts c ON c.id=t.contact_id LEFT JOIN crm_deals d ON d.id=t.deal_id LEFT JOIN users u ON u.id=t.assigned_to ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY CASE WHEN t.status='open' THEN 0 ELSE 1 END,t.due_at NULLS LAST,t.created_at DESC`,values);
 return r.rows;
}
async function createTask(x,admin){
 if(!String(x.title||'').trim()||(!x.contactId&&!x.dealId))throw Object.assign(new Error('عنوان وظیفه و اتصال آن به مشتری یا فرصت فروش الزامی است.'),{status:422});
 const assigned=await resolveUser(x.assignedTo);
 const r=await getPool().query(`INSERT INTO crm_tasks(contact_id,deal_id,title,description,task_type,priority,due_at,assigned_to,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
 [x.contactId||null,x.dealId||null,String(x.title).trim(),x.description||'',x.taskType||'followup',x.priority||'normal',x.dueAt||null,assigned,admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 if(x.contactId)await addActivity(x.contactId,{type:'task',subject:x.title,body:x.description||'',dueAt:x.dueAt||null},admin);
 return r.rows[0];
}
async function updateTask(id,x){
 const current=(await getPool().query('SELECT * FROM crm_tasks WHERE id=$1',[id])).rows[0];if(!current)return null;
 const assigned=Object.prototype.hasOwnProperty.call(x,'assignedTo')?await resolveUser(x.assignedTo):current.assigned_to;
 const status=x.status||current.status;
 const r=await getPool().query(`UPDATE crm_tasks SET title=$1,description=$2,task_type=$3,priority=$4,due_at=$5,assigned_to=$6,status=$7,completed_at=CASE WHEN $7='completed' THEN COALESCE(completed_at,NOW()) ELSE NULL END,updated_at=NOW() WHERE id=$8 RETURNING *`,
 [x.title||current.title,x.description??current.description,x.taskType||current.task_type,x.priority||current.priority,Object.prototype.hasOwnProperty.call(x,'dueAt')?(x.dueAt||null):current.due_at,assigned,status,id]);
 return r.rows[0];
}
async function deleteTask(id){return (await getPool().query('DELETE FROM crm_tasks WHERE id=$1',[id])).rowCount>0}
async function salesDashboard(){
 const db=getPool();
 const [stages,totals,tasks,monthly]=await Promise.all([
  db.query(`SELECT stage,COUNT(*)::int AS count,COALESCE(SUM(amount),0)::numeric AS amount,COALESCE(SUM(amount*probability/100),0)::numeric AS weighted FROM crm_deals GROUP BY stage ORDER BY stage`),
  db.query(`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE stage NOT IN ('won','lost'))::int AS open,COUNT(*) FILTER(WHERE stage='won')::int AS won,COUNT(*) FILTER(WHERE stage='lost')::int AS lost,COALESCE(SUM(amount) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS pipeline_value,COALESCE(SUM(amount) FILTER(WHERE stage='won' AND won_at>=date_trunc('month',NOW())),0)::numeric AS won_this_month,COALESCE(SUM(amount*probability/100) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS weighted_pipeline FROM crm_deals`),
  db.query(`SELECT COUNT(*) FILTER(WHERE status='open')::int AS open,COUNT(*) FILTER(WHERE status='open' AND due_at<NOW())::int AS overdue,COUNT(*) FILTER(WHERE status='completed' AND completed_at>=date_trunc('month',NOW()))::int AS completed_this_month FROM crm_tasks`),
  db.query(`SELECT date_trunc('month',won_at)::date AS month,COUNT(*)::int AS deals,COALESCE(SUM(amount),0)::numeric AS revenue FROM crm_deals WHERE stage='won' AND won_at>=NOW()-INTERVAL '6 months' GROUP BY 1 ORDER BY 1`)
 ]);
 return {stages:stages.rows,totals:totals.rows[0],tasks:tasks.rows[0],monthly:monthly.rows};
}

module.exports={list,create,update,remove,activities,addActivity,dashboard,timeline,listDeals,createDeal,updateDeal,deleteDeal,listTasks,createTask,updateTask,deleteTask,salesDashboard};
+values.length)}
 if(filters.assignee&&filters.assignee!=='all'){values.push(filters.assignee);where.push(`t.assigned_to::text=${values.length}`)}
 const r=await getPool().query(`SELECT t.*,c.name AS contact_name,d.title AS deal_title,u.username AS assignee_username FROM crm_tasks t LEFT JOIN crm_contacts c ON c.id=t.contact_id LEFT JOIN crm_deals d ON d.id=t.deal_id LEFT JOIN users u ON u.id=t.assigned_to ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY CASE WHEN t.status='open' THEN 0 ELSE 1 END,t.due_at NULLS LAST,t.created_at DESC`,values);
 return r.rows;
}
async function createTask(x,admin){
 if(!String(x.title||'').trim()||(!x.contactId&&!x.dealId))throw Object.assign(new Error('عنوان وظیفه و اتصال آن به مشتری یا فرصت فروش الزامی است.'),{status:422});
 const assigned=await resolveUser(x.assignedTo);
 const r=await getPool().query(`INSERT INTO crm_tasks(contact_id,deal_id,title,description,task_type,priority,due_at,assigned_to,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
 [x.contactId||null,x.dealId||null,String(x.title).trim(),x.description||'',x.taskType||'followup',x.priority||'normal',x.dueAt||null,assigned,admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 if(x.contactId)await addActivity(x.contactId,{type:'task',subject:x.title,body:x.description||'',dueAt:x.dueAt||null},admin);
 return r.rows[0];
}
async function updateTask(id,x){
 const current=(await getPool().query('SELECT * FROM crm_tasks WHERE id=$1',[id])).rows[0];if(!current)return null;
 const assigned=Object.prototype.hasOwnProperty.call(x,'assignedTo')?await resolveUser(x.assignedTo):current.assigned_to;
 const status=x.status||current.status;
 const r=await getPool().query(`UPDATE crm_tasks SET title=$1,description=$2,task_type=$3,priority=$4,due_at=$5,assigned_to=$6,status=$7,completed_at=CASE WHEN $7='completed' THEN COALESCE(completed_at,NOW()) ELSE NULL END,updated_at=NOW() WHERE id=$8 RETURNING *`,
 [x.title||current.title,x.description??current.description,x.taskType||current.task_type,x.priority||current.priority,Object.prototype.hasOwnProperty.call(x,'dueAt')?(x.dueAt||null):current.due_at,assigned,status,id]);
 return r.rows[0];
}
async function deleteTask(id){return (await getPool().query('DELETE FROM crm_tasks WHERE id=$1',[id])).rowCount>0}
async function salesDashboard(){
 const db=getPool();
 const [stages,totals,tasks,monthly]=await Promise.all([
  db.query(`SELECT stage,COUNT(*)::int AS count,COALESCE(SUM(amount),0)::numeric AS amount,COALESCE(SUM(amount*probability/100),0)::numeric AS weighted FROM crm_deals GROUP BY stage ORDER BY stage`),
  db.query(`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE stage NOT IN ('won','lost'))::int AS open,COUNT(*) FILTER(WHERE stage='won')::int AS won,COUNT(*) FILTER(WHERE stage='lost')::int AS lost,COALESCE(SUM(amount) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS pipeline_value,COALESCE(SUM(amount) FILTER(WHERE stage='won' AND won_at>=date_trunc('month',NOW())),0)::numeric AS won_this_month,COALESCE(SUM(amount*probability/100) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS weighted_pipeline FROM crm_deals`),
  db.query(`SELECT COUNT(*) FILTER(WHERE status='open')::int AS open,COUNT(*) FILTER(WHERE status='open' AND due_at<NOW())::int AS overdue,COUNT(*) FILTER(WHERE status='completed' AND completed_at>=date_trunc('month',NOW()))::int AS completed_this_month FROM crm_tasks`),
  db.query(`SELECT date_trunc('month',won_at)::date AS month,COUNT(*)::int AS deals,COALESCE(SUM(amount),0)::numeric AS revenue FROM crm_deals WHERE stage='won' AND won_at>=NOW()-INTERVAL '6 months' GROUP BY 1 ORDER BY 1`)
 ]);
 return {stages:stages.rows,totals:totals.rows[0],tasks:tasks.rows[0],monthly:monthly.rows};
}

module.exports={list,create,update,remove,activities,addActivity,dashboard,timeline,listDeals,createDeal,updateDeal,deleteDeal,listTasks,createTask,updateTask,deleteTask,salesDashboard};
+values.length)}
 if(filters.owner&&filters.owner!=='all'){values.push(filters.owner);where.push(`d.owner_id::text=${values.length}`)}
 const r=await getPool().query(`SELECT d.*,c.name AS contact_name,c.company,u.username AS owner_username FROM crm_deals d JOIN crm_contacts c ON c.id=d.contact_id LEFT JOIN users u ON u.id=d.owner_id ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY d.updated_at DESC`,values);
 return r.rows;
}
async function createDeal(x,admin){
 if(!x.contactId||!String(x.title||'').trim())throw Object.assign(new Error('انتخاب مشتری و عنوان فرصت فروش الزامی است.'),{status:422});
 const amount=Number(x.amount||0),probability=Number(x.probability??20);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=await resolveUser(x.ownerId);
 const r=await getPool().query(`INSERT INTO crm_deals(contact_id,title,amount,currency,stage,probability,expected_close_date,owner_id,source,notes,created_by)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
 [x.contactId,String(x.title).trim(),amount,x.currency||'تومان',x.stage||'qualification',probability,x.expectedCloseDate||null,owner,x.source||'',x.notes||'',admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 await analytics.log({role:'admin',action:'crm_deal_created',entity:'crm_deal',entityId:r.rows[0].id,meta:{title:x.title,amount}});
 return r.rows[0];
}
async function updateDeal(id,x,admin){
 const current=(await getPool().query('SELECT * FROM crm_deals WHERE id=$1',[id])).rows[0];if(!current)return null;
 const amount=Number(x.amount??current.amount),probability=Number(x.probability??current.probability);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=Object.prototype.hasOwnProperty.call(x,'ownerId')?await resolveUser(x.ownerId):current.owner_id;
 const stage=x.stage||current.stage;
 const r=await getPool().query(`UPDATE crm_deals SET title=$1,amount=$2,currency=$3,stage=$4,probability=$5,expected_close_date=$6,owner_id=$7,source=$8,notes=$9,lost_reason=$10,won_at=CASE WHEN $4='won' THEN COALESCE(won_at,NOW()) WHEN $4<>'won' THEN NULL ELSE won_at END,updated_at=NOW() WHERE id=$11 RETURNING *`,
 [x.title||current.title,amount,x.currency||current.currency,stage,probability,Object.prototype.hasOwnProperty.call(x,'expectedCloseDate')?(x.expectedCloseDate||null):current.expected_close_date,owner,x.source??current.source,x.notes??current.notes,x.lostReason??current.lost_reason,id]);
 await analytics.log({role:'admin',action:'crm_deal_updated',entity:'crm_deal',entityId:id,meta:{stage}});
 return r.rows[0];
}
async function deleteDeal(id){return (await getPool().query('DELETE FROM crm_deals WHERE id=$1',[id])).rowCount>0}
async function listTasks(filters={}){
 const values=[];const where=[];
 if(filters.status&&filters.status!=='all'){values.push(filters.status);where.push(`t.status=${values.length}`)}
 if(filters.assignee&&filters.assignee!=='all'){values.push(filters.assignee);where.push(`t.assigned_to::text=${values.length}`)}
 const r=await getPool().query(`SELECT t.*,c.name AS contact_name,d.title AS deal_title,u.username AS assignee_username FROM crm_tasks t LEFT JOIN crm_contacts c ON c.id=t.contact_id LEFT JOIN crm_deals d ON d.id=t.deal_id LEFT JOIN users u ON u.id=t.assigned_to ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY CASE WHEN t.status='open' THEN 0 ELSE 1 END,t.due_at NULLS LAST,t.created_at DESC`,values);
 return r.rows;
}
async function createTask(x,admin){
 if(!String(x.title||'').trim()||(!x.contactId&&!x.dealId))throw Object.assign(new Error('عنوان وظیفه و اتصال آن به مشتری یا فرصت فروش الزامی است.'),{status:422});
 const assigned=await resolveUser(x.assignedTo);
 const r=await getPool().query(`INSERT INTO crm_tasks(contact_id,deal_id,title,description,task_type,priority,due_at,assigned_to,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
 [x.contactId||null,x.dealId||null,String(x.title).trim(),x.description||'',x.taskType||'followup',x.priority||'normal',x.dueAt||null,assigned,admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 if(x.contactId)await addActivity(x.contactId,{type:'task',subject:x.title,body:x.description||'',dueAt:x.dueAt||null},admin);
 return r.rows[0];
}
async function updateTask(id,x){
 const current=(await getPool().query('SELECT * FROM crm_tasks WHERE id=$1',[id])).rows[0];if(!current)return null;
 const assigned=Object.prototype.hasOwnProperty.call(x,'assignedTo')?await resolveUser(x.assignedTo):current.assigned_to;
 const status=x.status||current.status;
 const r=await getPool().query(`UPDATE crm_tasks SET title=$1,description=$2,task_type=$3,priority=$4,due_at=$5,assigned_to=$6,status=$7,completed_at=CASE WHEN $7='completed' THEN COALESCE(completed_at,NOW()) ELSE NULL END,updated_at=NOW() WHERE id=$8 RETURNING *`,
 [x.title||current.title,x.description??current.description,x.taskType||current.task_type,x.priority||current.priority,Object.prototype.hasOwnProperty.call(x,'dueAt')?(x.dueAt||null):current.due_at,assigned,status,id]);
 return r.rows[0];
}
async function deleteTask(id){return (await getPool().query('DELETE FROM crm_tasks WHERE id=$1',[id])).rowCount>0}
async function salesDashboard(){
 const db=getPool();
 const [stages,totals,tasks,monthly]=await Promise.all([
  db.query(`SELECT stage,COUNT(*)::int AS count,COALESCE(SUM(amount),0)::numeric AS amount,COALESCE(SUM(amount*probability/100),0)::numeric AS weighted FROM crm_deals GROUP BY stage ORDER BY stage`),
  db.query(`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE stage NOT IN ('won','lost'))::int AS open,COUNT(*) FILTER(WHERE stage='won')::int AS won,COUNT(*) FILTER(WHERE stage='lost')::int AS lost,COALESCE(SUM(amount) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS pipeline_value,COALESCE(SUM(amount) FILTER(WHERE stage='won' AND won_at>=date_trunc('month',NOW())),0)::numeric AS won_this_month,COALESCE(SUM(amount*probability/100) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS weighted_pipeline FROM crm_deals`),
  db.query(`SELECT COUNT(*) FILTER(WHERE status='open')::int AS open,COUNT(*) FILTER(WHERE status='open' AND due_at<NOW())::int AS overdue,COUNT(*) FILTER(WHERE status='completed' AND completed_at>=date_trunc('month',NOW()))::int AS completed_this_month FROM crm_tasks`),
  db.query(`SELECT date_trunc('month',won_at)::date AS month,COUNT(*)::int AS deals,COALESCE(SUM(amount),0)::numeric AS revenue FROM crm_deals WHERE stage='won' AND won_at>=NOW()-INTERVAL '6 months' GROUP BY 1 ORDER BY 1`)
 ]);
 return {stages:stages.rows,totals:totals.rows[0],tasks:tasks.rows[0],monthly:monthly.rows};
}

module.exports={list,create,update,remove,activities,addActivity,dashboard,timeline,listDeals,createDeal,updateDeal,deleteDeal,listTasks,createTask,updateTask,deleteTask,salesDashboard};
+values.length)}
 const r=await getPool().query(`SELECT d.*,c.name AS contact_name,c.company,u.username AS owner_username FROM crm_deals d JOIN crm_contacts c ON c.id=d.contact_id LEFT JOIN users u ON u.id=d.owner_id ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY d.updated_at DESC`,values);
 return r.rows;
}
async function createDeal(x,admin){
 if(!x.contactId||!String(x.title||'').trim())throw Object.assign(new Error('انتخاب مشتری و عنوان فرصت فروش الزامی است.'),{status:422});
 const amount=Number(x.amount||0),probability=Number(x.probability??20);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=await resolveUser(x.ownerId);
 const r=await getPool().query(`INSERT INTO crm_deals(contact_id,title,amount,currency,stage,probability,expected_close_date,owner_id,source,notes,created_by)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
 [x.contactId,String(x.title).trim(),amount,x.currency||'تومان',x.stage||'qualification',probability,x.expectedCloseDate||null,owner,x.source||'',x.notes||'',admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 await analytics.log({role:'admin',action:'crm_deal_created',entity:'crm_deal',entityId:r.rows[0].id,meta:{title:x.title,amount}});
 return r.rows[0];
}
async function updateDeal(id,x,admin){
 const current=(await getPool().query('SELECT * FROM crm_deals WHERE id=$1',[id])).rows[0];if(!current)return null;
 const amount=Number(x.amount??current.amount),probability=Number(x.probability??current.probability);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=Object.prototype.hasOwnProperty.call(x,'ownerId')?await resolveUser(x.ownerId):current.owner_id;
 const stage=x.stage||current.stage;
 const r=await getPool().query(`UPDATE crm_deals SET title=$1,amount=$2,currency=$3,stage=$4,probability=$5,expected_close_date=$6,owner_id=$7,source=$8,notes=$9,lost_reason=$10,won_at=CASE WHEN $4='won' THEN COALESCE(won_at,NOW()) WHEN $4<>'won' THEN NULL ELSE won_at END,updated_at=NOW() WHERE id=$11 RETURNING *`,
 [x.title||current.title,amount,x.currency||current.currency,stage,probability,Object.prototype.hasOwnProperty.call(x,'expectedCloseDate')?(x.expectedCloseDate||null):current.expected_close_date,owner,x.source??current.source,x.notes??current.notes,x.lostReason??current.lost_reason,id]);
 await analytics.log({role:'admin',action:'crm_deal_updated',entity:'crm_deal',entityId:id,meta:{stage}});
 return r.rows[0];
}
async function deleteDeal(id){return (await getPool().query('DELETE FROM crm_deals WHERE id=$1',[id])).rowCount>0}
async function listTasks(filters={}){
 const values=[];const where=[];
 if(filters.status&&filters.status!=='all'){values.push(filters.status);where.push(`t.status=${values.length}`)}
 if(filters.assignee&&filters.assignee!=='all'){values.push(filters.assignee);where.push(`t.assigned_to::text=${values.length}`)}
 const r=await getPool().query(`SELECT t.*,c.name AS contact_name,d.title AS deal_title,u.username AS assignee_username FROM crm_tasks t LEFT JOIN crm_contacts c ON c.id=t.contact_id LEFT JOIN crm_deals d ON d.id=t.deal_id LEFT JOIN users u ON u.id=t.assigned_to ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY CASE WHEN t.status='open' THEN 0 ELSE 1 END,t.due_at NULLS LAST,t.created_at DESC`,values);
 return r.rows;
}
async function createTask(x,admin){
 if(!String(x.title||'').trim()||(!x.contactId&&!x.dealId))throw Object.assign(new Error('عنوان وظیفه و اتصال آن به مشتری یا فرصت فروش الزامی است.'),{status:422});
 const assigned=await resolveUser(x.assignedTo);
 const r=await getPool().query(`INSERT INTO crm_tasks(contact_id,deal_id,title,description,task_type,priority,due_at,assigned_to,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
 [x.contactId||null,x.dealId||null,String(x.title).trim(),x.description||'',x.taskType||'followup',x.priority||'normal',x.dueAt||null,assigned,admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 if(x.contactId)await addActivity(x.contactId,{type:'task',subject:x.title,body:x.description||'',dueAt:x.dueAt||null},admin);
 return r.rows[0];
}
async function updateTask(id,x){
 const current=(await getPool().query('SELECT * FROM crm_tasks WHERE id=$1',[id])).rows[0];if(!current)return null;
 const assigned=Object.prototype.hasOwnProperty.call(x,'assignedTo')?await resolveUser(x.assignedTo):current.assigned_to;
 const status=x.status||current.status;
 const r=await getPool().query(`UPDATE crm_tasks SET title=$1,description=$2,task_type=$3,priority=$4,due_at=$5,assigned_to=$6,status=$7,completed_at=CASE WHEN $7='completed' THEN COALESCE(completed_at,NOW()) ELSE NULL END,updated_at=NOW() WHERE id=$8 RETURNING *`,
 [x.title||current.title,x.description??current.description,x.taskType||current.task_type,x.priority||current.priority,Object.prototype.hasOwnProperty.call(x,'dueAt')?(x.dueAt||null):current.due_at,assigned,status,id]);
 return r.rows[0];
}
async function deleteTask(id){return (await getPool().query('DELETE FROM crm_tasks WHERE id=$1',[id])).rowCount>0}
async function salesDashboard(){
 const db=getPool();
 const [stages,totals,tasks,monthly]=await Promise.all([
  db.query(`SELECT stage,COUNT(*)::int AS count,COALESCE(SUM(amount),0)::numeric AS amount,COALESCE(SUM(amount*probability/100),0)::numeric AS weighted FROM crm_deals GROUP BY stage ORDER BY stage`),
  db.query(`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE stage NOT IN ('won','lost'))::int AS open,COUNT(*) FILTER(WHERE stage='won')::int AS won,COUNT(*) FILTER(WHERE stage='lost')::int AS lost,COALESCE(SUM(amount) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS pipeline_value,COALESCE(SUM(amount) FILTER(WHERE stage='won' AND won_at>=date_trunc('month',NOW())),0)::numeric AS won_this_month,COALESCE(SUM(amount*probability/100) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS weighted_pipeline FROM crm_deals`),
  db.query(`SELECT COUNT(*) FILTER(WHERE status='open')::int AS open,COUNT(*) FILTER(WHERE status='open' AND due_at<NOW())::int AS overdue,COUNT(*) FILTER(WHERE status='completed' AND completed_at>=date_trunc('month',NOW()))::int AS completed_this_month FROM crm_tasks`),
  db.query(`SELECT date_trunc('month',won_at)::date AS month,COUNT(*)::int AS deals,COALESCE(SUM(amount),0)::numeric AS revenue FROM crm_deals WHERE stage='won' AND won_at>=NOW()-INTERVAL '6 months' GROUP BY 1 ORDER BY 1`)
 ]);
 return {stages:stages.rows,totals:totals.rows[0],tasks:tasks.rows[0],monthly:monthly.rows};
}

module.exports={list,create,update,remove,activities,addActivity,dashboard,timeline,listDeals,createDeal,updateDeal,deleteDeal,listTasks,createTask,updateTask,deleteTask,salesDashboard};
+values.length)}
 if(filters.owner&&filters.owner!=='all'){values.push(filters.owner);where.push(`d.owner_id::text=${values.length}`)}
 const r=await getPool().query(`SELECT d.*,c.name AS contact_name,c.company,u.username AS owner_username FROM crm_deals d JOIN crm_contacts c ON c.id=d.contact_id LEFT JOIN users u ON u.id=d.owner_id ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY d.updated_at DESC`,values);
 return r.rows;
}
async function createDeal(x,admin){
 if(!x.contactId||!String(x.title||'').trim())throw Object.assign(new Error('انتخاب مشتری و عنوان فرصت فروش الزامی است.'),{status:422});
 const amount=Number(x.amount||0),probability=Number(x.probability??20);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=await resolveUser(x.ownerId);
 const r=await getPool().query(`INSERT INTO crm_deals(contact_id,title,amount,currency,stage,probability,expected_close_date,owner_id,source,notes,created_by)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
 [x.contactId,String(x.title).trim(),amount,x.currency||'تومان',x.stage||'qualification',probability,x.expectedCloseDate||null,owner,x.source||'',x.notes||'',admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 await analytics.log({role:'admin',action:'crm_deal_created',entity:'crm_deal',entityId:r.rows[0].id,meta:{title:x.title,amount}});
 return r.rows[0];
}
async function updateDeal(id,x,admin){
 const current=(await getPool().query('SELECT * FROM crm_deals WHERE id=$1',[id])).rows[0];if(!current)return null;
 const amount=Number(x.amount??current.amount),probability=Number(x.probability??current.probability);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=Object.prototype.hasOwnProperty.call(x,'ownerId')?await resolveUser(x.ownerId):current.owner_id;
 const stage=x.stage||current.stage;
 const r=await getPool().query(`UPDATE crm_deals SET title=$1,amount=$2,currency=$3,stage=$4,probability=$5,expected_close_date=$6,owner_id=$7,source=$8,notes=$9,lost_reason=$10,won_at=CASE WHEN $4='won' THEN COALESCE(won_at,NOW()) WHEN $4<>'won' THEN NULL ELSE won_at END,updated_at=NOW() WHERE id=$11 RETURNING *`,
 [x.title||current.title,amount,x.currency||current.currency,stage,probability,Object.prototype.hasOwnProperty.call(x,'expectedCloseDate')?(x.expectedCloseDate||null):current.expected_close_date,owner,x.source??current.source,x.notes??current.notes,x.lostReason??current.lost_reason,id]);
 await analytics.log({role:'admin',action:'crm_deal_updated',entity:'crm_deal',entityId:id,meta:{stage}});
 return r.rows[0];
}
async function deleteDeal(id){return (await getPool().query('DELETE FROM crm_deals WHERE id=$1',[id])).rowCount>0}
async function listTasks(filters={}){
 const values=[];const where=[];
 if(filters.status&&filters.status!=='all'){values.push(filters.status);where.push(`t.status=${values.length}`)}
 if(filters.assignee&&filters.assignee!=='all'){values.push(filters.assignee);where.push(`t.assigned_to::text=${values.length}`)}
 const r=await getPool().query(`SELECT t.*,c.name AS contact_name,d.title AS deal_title,u.username AS assignee_username FROM crm_tasks t LEFT JOIN crm_contacts c ON c.id=t.contact_id LEFT JOIN crm_deals d ON d.id=t.deal_id LEFT JOIN users u ON u.id=t.assigned_to ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY CASE WHEN t.status='open' THEN 0 ELSE 1 END,t.due_at NULLS LAST,t.created_at DESC`,values);
 return r.rows;
}
async function createTask(x,admin){
 if(!String(x.title||'').trim()||(!x.contactId&&!x.dealId))throw Object.assign(new Error('عنوان وظیفه و اتصال آن به مشتری یا فرصت فروش الزامی است.'),{status:422});
 const assigned=await resolveUser(x.assignedTo);
 const r=await getPool().query(`INSERT INTO crm_tasks(contact_id,deal_id,title,description,task_type,priority,due_at,assigned_to,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
 [x.contactId||null,x.dealId||null,String(x.title).trim(),x.description||'',x.taskType||'followup',x.priority||'normal',x.dueAt||null,assigned,admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 if(x.contactId)await addActivity(x.contactId,{type:'task',subject:x.title,body:x.description||'',dueAt:x.dueAt||null},admin);
 return r.rows[0];
}
async function updateTask(id,x){
 const current=(await getPool().query('SELECT * FROM crm_tasks WHERE id=$1',[id])).rows[0];if(!current)return null;
 const assigned=Object.prototype.hasOwnProperty.call(x,'assignedTo')?await resolveUser(x.assignedTo):current.assigned_to;
 const status=x.status||current.status;
 const r=await getPool().query(`UPDATE crm_tasks SET title=$1,description=$2,task_type=$3,priority=$4,due_at=$5,assigned_to=$6,status=$7,completed_at=CASE WHEN $7='completed' THEN COALESCE(completed_at,NOW()) ELSE NULL END,updated_at=NOW() WHERE id=$8 RETURNING *`,
 [x.title||current.title,x.description??current.description,x.taskType||current.task_type,x.priority||current.priority,Object.prototype.hasOwnProperty.call(x,'dueAt')?(x.dueAt||null):current.due_at,assigned,status,id]);
 return r.rows[0];
}
async function deleteTask(id){return (await getPool().query('DELETE FROM crm_tasks WHERE id=$1',[id])).rowCount>0}
async function salesDashboard(){
 const db=getPool();
 const [stages,totals,tasks,monthly]=await Promise.all([
  db.query(`SELECT stage,COUNT(*)::int AS count,COALESCE(SUM(amount),0)::numeric AS amount,COALESCE(SUM(amount*probability/100),0)::numeric AS weighted FROM crm_deals GROUP BY stage ORDER BY stage`),
  db.query(`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE stage NOT IN ('won','lost'))::int AS open,COUNT(*) FILTER(WHERE stage='won')::int AS won,COUNT(*) FILTER(WHERE stage='lost')::int AS lost,COALESCE(SUM(amount) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS pipeline_value,COALESCE(SUM(amount) FILTER(WHERE stage='won' AND won_at>=date_trunc('month',NOW())),0)::numeric AS won_this_month,COALESCE(SUM(amount*probability/100) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS weighted_pipeline FROM crm_deals`),
  db.query(`SELECT COUNT(*) FILTER(WHERE status='open')::int AS open,COUNT(*) FILTER(WHERE status='open' AND due_at<NOW())::int AS overdue,COUNT(*) FILTER(WHERE status='completed' AND completed_at>=date_trunc('month',NOW()))::int AS completed_this_month FROM crm_tasks`),
  db.query(`SELECT date_trunc('month',won_at)::date AS month,COUNT(*)::int AS deals,COALESCE(SUM(amount),0)::numeric AS revenue FROM crm_deals WHERE stage='won' AND won_at>=NOW()-INTERVAL '6 months' GROUP BY 1 ORDER BY 1`)
 ]);
 return {stages:stages.rows,totals:totals.rows[0],tasks:tasks.rows[0],monthly:monthly.rows};
}

module.exports={list,create,update,remove,activities,addActivity,dashboard,timeline,listDeals,createDeal,updateDeal,deleteDeal,listTasks,createTask,updateTask,deleteTask,salesDashboard};
+values.length)}
 const r=await getPool().query(`SELECT t.*,c.name AS contact_name,d.title AS deal_title,u.username AS assignee_username FROM crm_tasks t LEFT JOIN crm_contacts c ON c.id=t.contact_id LEFT JOIN crm_deals d ON d.id=t.deal_id LEFT JOIN users u ON u.id=t.assigned_to ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY CASE WHEN t.status='open' THEN 0 ELSE 1 END,t.due_at NULLS LAST,t.created_at DESC`,values);
 return r.rows;
}
async function createTask(x,admin){
 if(!String(x.title||'').trim()||(!x.contactId&&!x.dealId))throw Object.assign(new Error('عنوان وظیفه و اتصال آن به مشتری یا فرصت فروش الزامی است.'),{status:422});
 const assigned=await resolveUser(x.assignedTo);
 const r=await getPool().query(`INSERT INTO crm_tasks(contact_id,deal_id,title,description,task_type,priority,due_at,assigned_to,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
 [x.contactId||null,x.dealId||null,String(x.title).trim(),x.description||'',x.taskType||'followup',x.priority||'normal',x.dueAt||null,assigned,admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 if(x.contactId)await addActivity(x.contactId,{type:'task',subject:x.title,body:x.description||'',dueAt:x.dueAt||null},admin);
 return r.rows[0];
}
async function updateTask(id,x){
 const current=(await getPool().query('SELECT * FROM crm_tasks WHERE id=$1',[id])).rows[0];if(!current)return null;
 const assigned=Object.prototype.hasOwnProperty.call(x,'assignedTo')?await resolveUser(x.assignedTo):current.assigned_to;
 const status=x.status||current.status;
 const r=await getPool().query(`UPDATE crm_tasks SET title=$1,description=$2,task_type=$3,priority=$4,due_at=$5,assigned_to=$6,status=$7,completed_at=CASE WHEN $7='completed' THEN COALESCE(completed_at,NOW()) ELSE NULL END,updated_at=NOW() WHERE id=$8 RETURNING *`,
 [x.title||current.title,x.description??current.description,x.taskType||current.task_type,x.priority||current.priority,Object.prototype.hasOwnProperty.call(x,'dueAt')?(x.dueAt||null):current.due_at,assigned,status,id]);
 return r.rows[0];
}
async function deleteTask(id){return (await getPool().query('DELETE FROM crm_tasks WHERE id=$1',[id])).rowCount>0}
async function salesDashboard(){
 const db=getPool();
 const [stages,totals,tasks,monthly]=await Promise.all([
  db.query(`SELECT stage,COUNT(*)::int AS count,COALESCE(SUM(amount),0)::numeric AS amount,COALESCE(SUM(amount*probability/100),0)::numeric AS weighted FROM crm_deals GROUP BY stage ORDER BY stage`),
  db.query(`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE stage NOT IN ('won','lost'))::int AS open,COUNT(*) FILTER(WHERE stage='won')::int AS won,COUNT(*) FILTER(WHERE stage='lost')::int AS lost,COALESCE(SUM(amount) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS pipeline_value,COALESCE(SUM(amount) FILTER(WHERE stage='won' AND won_at>=date_trunc('month',NOW())),0)::numeric AS won_this_month,COALESCE(SUM(amount*probability/100) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS weighted_pipeline FROM crm_deals`),
  db.query(`SELECT COUNT(*) FILTER(WHERE status='open')::int AS open,COUNT(*) FILTER(WHERE status='open' AND due_at<NOW())::int AS overdue,COUNT(*) FILTER(WHERE status='completed' AND completed_at>=date_trunc('month',NOW()))::int AS completed_this_month FROM crm_tasks`),
  db.query(`SELECT date_trunc('month',won_at)::date AS month,COUNT(*)::int AS deals,COALESCE(SUM(amount),0)::numeric AS revenue FROM crm_deals WHERE stage='won' AND won_at>=NOW()-INTERVAL '6 months' GROUP BY 1 ORDER BY 1`)
 ]);
 return {stages:stages.rows,totals:totals.rows[0],tasks:tasks.rows[0],monthly:monthly.rows};
}

module.exports={list,create,update,remove,activities,addActivity,dashboard,timeline,listDeals,createDeal,updateDeal,deleteDeal,listTasks,createTask,updateTask,deleteTask,salesDashboard};
+values.length)}
 if(filters.owner&&filters.owner!=='all'){values.push(filters.owner);where.push(`d.owner_id::text=${values.length}`)}
 const r=await getPool().query(`SELECT d.*,c.name AS contact_name,c.company,u.username AS owner_username FROM crm_deals d JOIN crm_contacts c ON c.id=d.contact_id LEFT JOIN users u ON u.id=d.owner_id ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY d.updated_at DESC`,values);
 return r.rows;
}
async function createDeal(x,admin){
 if(!x.contactId||!String(x.title||'').trim())throw Object.assign(new Error('انتخاب مشتری و عنوان فرصت فروش الزامی است.'),{status:422});
 const amount=Number(x.amount||0),probability=Number(x.probability??20);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=await resolveUser(x.ownerId);
 const r=await getPool().query(`INSERT INTO crm_deals(contact_id,title,amount,currency,stage,probability,expected_close_date,owner_id,source,notes,created_by)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
 [x.contactId,String(x.title).trim(),amount,x.currency||'تومان',x.stage||'qualification',probability,x.expectedCloseDate||null,owner,x.source||'',x.notes||'',admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 await analytics.log({role:'admin',action:'crm_deal_created',entity:'crm_deal',entityId:r.rows[0].id,meta:{title:x.title,amount}});
 return r.rows[0];
}
async function updateDeal(id,x,admin){
 const current=(await getPool().query('SELECT * FROM crm_deals WHERE id=$1',[id])).rows[0];if(!current)return null;
 const amount=Number(x.amount??current.amount),probability=Number(x.probability??current.probability);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=Object.prototype.hasOwnProperty.call(x,'ownerId')?await resolveUser(x.ownerId):current.owner_id;
 const stage=x.stage||current.stage;
 const r=await getPool().query(`UPDATE crm_deals SET title=$1,amount=$2,currency=$3,stage=$4,probability=$5,expected_close_date=$6,owner_id=$7,source=$8,notes=$9,lost_reason=$10,won_at=CASE WHEN $4='won' THEN COALESCE(won_at,NOW()) WHEN $4<>'won' THEN NULL ELSE won_at END,updated_at=NOW() WHERE id=$11 RETURNING *`,
 [x.title||current.title,amount,x.currency||current.currency,stage,probability,Object.prototype.hasOwnProperty.call(x,'expectedCloseDate')?(x.expectedCloseDate||null):current.expected_close_date,owner,x.source??current.source,x.notes??current.notes,x.lostReason??current.lost_reason,id]);
 await analytics.log({role:'admin',action:'crm_deal_updated',entity:'crm_deal',entityId:id,meta:{stage}});
 return r.rows[0];
}
async function deleteDeal(id){return (await getPool().query('DELETE FROM crm_deals WHERE id=$1',[id])).rowCount>0}
async function listTasks(filters={}){
 const values=[];const where=[];
 if(filters.status&&filters.status!=='all'){values.push(filters.status);where.push(`t.status=${values.length}`)}
 if(filters.assignee&&filters.assignee!=='all'){values.push(filters.assignee);where.push(`t.assigned_to::text=${values.length}`)}
 const r=await getPool().query(`SELECT t.*,c.name AS contact_name,d.title AS deal_title,u.username AS assignee_username FROM crm_tasks t LEFT JOIN crm_contacts c ON c.id=t.contact_id LEFT JOIN crm_deals d ON d.id=t.deal_id LEFT JOIN users u ON u.id=t.assigned_to ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY CASE WHEN t.status='open' THEN 0 ELSE 1 END,t.due_at NULLS LAST,t.created_at DESC`,values);
 return r.rows;
}
async function createTask(x,admin){
 if(!String(x.title||'').trim()||(!x.contactId&&!x.dealId))throw Object.assign(new Error('عنوان وظیفه و اتصال آن به مشتری یا فرصت فروش الزامی است.'),{status:422});
 const assigned=await resolveUser(x.assignedTo);
 const r=await getPool().query(`INSERT INTO crm_tasks(contact_id,deal_id,title,description,task_type,priority,due_at,assigned_to,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
 [x.contactId||null,x.dealId||null,String(x.title).trim(),x.description||'',x.taskType||'followup',x.priority||'normal',x.dueAt||null,assigned,admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 if(x.contactId)await addActivity(x.contactId,{type:'task',subject:x.title,body:x.description||'',dueAt:x.dueAt||null},admin);
 return r.rows[0];
}
async function updateTask(id,x){
 const current=(await getPool().query('SELECT * FROM crm_tasks WHERE id=$1',[id])).rows[0];if(!current)return null;
 const assigned=Object.prototype.hasOwnProperty.call(x,'assignedTo')?await resolveUser(x.assignedTo):current.assigned_to;
 const status=x.status||current.status;
 const r=await getPool().query(`UPDATE crm_tasks SET title=$1,description=$2,task_type=$3,priority=$4,due_at=$5,assigned_to=$6,status=$7,completed_at=CASE WHEN $7='completed' THEN COALESCE(completed_at,NOW()) ELSE NULL END,updated_at=NOW() WHERE id=$8 RETURNING *`,
 [x.title||current.title,x.description??current.description,x.taskType||current.task_type,x.priority||current.priority,Object.prototype.hasOwnProperty.call(x,'dueAt')?(x.dueAt||null):current.due_at,assigned,status,id]);
 return r.rows[0];
}
async function deleteTask(id){return (await getPool().query('DELETE FROM crm_tasks WHERE id=$1',[id])).rowCount>0}
async function salesDashboard(){
 const db=getPool();
 const [stages,totals,tasks,monthly]=await Promise.all([
  db.query(`SELECT stage,COUNT(*)::int AS count,COALESCE(SUM(amount),0)::numeric AS amount,COALESCE(SUM(amount*probability/100),0)::numeric AS weighted FROM crm_deals GROUP BY stage ORDER BY stage`),
  db.query(`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE stage NOT IN ('won','lost'))::int AS open,COUNT(*) FILTER(WHERE stage='won')::int AS won,COUNT(*) FILTER(WHERE stage='lost')::int AS lost,COALESCE(SUM(amount) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS pipeline_value,COALESCE(SUM(amount) FILTER(WHERE stage='won' AND won_at>=date_trunc('month',NOW())),0)::numeric AS won_this_month,COALESCE(SUM(amount*probability/100) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS weighted_pipeline FROM crm_deals`),
  db.query(`SELECT COUNT(*) FILTER(WHERE status='open')::int AS open,COUNT(*) FILTER(WHERE status='open' AND due_at<NOW())::int AS overdue,COUNT(*) FILTER(WHERE status='completed' AND completed_at>=date_trunc('month',NOW()))::int AS completed_this_month FROM crm_tasks`),
  db.query(`SELECT date_trunc('month',won_at)::date AS month,COUNT(*)::int AS deals,COALESCE(SUM(amount),0)::numeric AS revenue FROM crm_deals WHERE stage='won' AND won_at>=NOW()-INTERVAL '6 months' GROUP BY 1 ORDER BY 1`)
 ]);
 return {stages:stages.rows,totals:totals.rows[0],tasks:tasks.rows[0],monthly:monthly.rows};
}

module.exports={list,create,update,remove,activities,addActivity,dashboard,timeline,listDeals,createDeal,updateDeal,deleteDeal,listTasks,createTask,updateTask,deleteTask,salesDashboard};
+values.length)}
 const r=await getPool().query(`SELECT d.*,c.name AS contact_name,c.company,u.username AS owner_username FROM crm_deals d JOIN crm_contacts c ON c.id=d.contact_id LEFT JOIN users u ON u.id=d.owner_id ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY d.updated_at DESC`,values);
 return r.rows;
}
async function createDeal(x,admin){
 if(!x.contactId||!String(x.title||'').trim())throw Object.assign(new Error('انتخاب مشتری و عنوان فرصت فروش الزامی است.'),{status:422});
 const amount=Number(x.amount||0),probability=Number(x.probability??20);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=await resolveUser(x.ownerId);
 const r=await getPool().query(`INSERT INTO crm_deals(contact_id,title,amount,currency,stage,probability,expected_close_date,owner_id,source,notes,created_by)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
 [x.contactId,String(x.title).trim(),amount,x.currency||'تومان',x.stage||'qualification',probability,x.expectedCloseDate||null,owner,x.source||'',x.notes||'',admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 await analytics.log({role:'admin',action:'crm_deal_created',entity:'crm_deal',entityId:r.rows[0].id,meta:{title:x.title,amount}});
 return r.rows[0];
}
async function updateDeal(id,x,admin){
 const current=(await getPool().query('SELECT * FROM crm_deals WHERE id=$1',[id])).rows[0];if(!current)return null;
 const amount=Number(x.amount??current.amount),probability=Number(x.probability??current.probability);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=Object.prototype.hasOwnProperty.call(x,'ownerId')?await resolveUser(x.ownerId):current.owner_id;
 const stage=x.stage||current.stage;
 const r=await getPool().query(`UPDATE crm_deals SET title=$1,amount=$2,currency=$3,stage=$4,probability=$5,expected_close_date=$6,owner_id=$7,source=$8,notes=$9,lost_reason=$10,won_at=CASE WHEN $4='won' THEN COALESCE(won_at,NOW()) WHEN $4<>'won' THEN NULL ELSE won_at END,updated_at=NOW() WHERE id=$11 RETURNING *`,
 [x.title||current.title,amount,x.currency||current.currency,stage,probability,Object.prototype.hasOwnProperty.call(x,'expectedCloseDate')?(x.expectedCloseDate||null):current.expected_close_date,owner,x.source??current.source,x.notes??current.notes,x.lostReason??current.lost_reason,id]);
 await analytics.log({role:'admin',action:'crm_deal_updated',entity:'crm_deal',entityId:id,meta:{stage}});
 return r.rows[0];
}
async function deleteDeal(id){return (await getPool().query('DELETE FROM crm_deals WHERE id=$1',[id])).rowCount>0}
async function listTasks(filters={}){
 const values=[];const where=[];
 if(filters.status&&filters.status!=='all'){values.push(filters.status);where.push(`t.status=${values.length}`)}
 if(filters.assignee&&filters.assignee!=='all'){values.push(filters.assignee);where.push(`t.assigned_to::text=${values.length}`)}
 const r=await getPool().query(`SELECT t.*,c.name AS contact_name,d.title AS deal_title,u.username AS assignee_username FROM crm_tasks t LEFT JOIN crm_contacts c ON c.id=t.contact_id LEFT JOIN crm_deals d ON d.id=t.deal_id LEFT JOIN users u ON u.id=t.assigned_to ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY CASE WHEN t.status='open' THEN 0 ELSE 1 END,t.due_at NULLS LAST,t.created_at DESC`,values);
 return r.rows;
}
async function createTask(x,admin){
 if(!String(x.title||'').trim()||(!x.contactId&&!x.dealId))throw Object.assign(new Error('عنوان وظیفه و اتصال آن به مشتری یا فرصت فروش الزامی است.'),{status:422});
 const assigned=await resolveUser(x.assignedTo);
 const r=await getPool().query(`INSERT INTO crm_tasks(contact_id,deal_id,title,description,task_type,priority,due_at,assigned_to,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
 [x.contactId||null,x.dealId||null,String(x.title).trim(),x.description||'',x.taskType||'followup',x.priority||'normal',x.dueAt||null,assigned,admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 if(x.contactId)await addActivity(x.contactId,{type:'task',subject:x.title,body:x.description||'',dueAt:x.dueAt||null},admin);
 return r.rows[0];
}
async function updateTask(id,x){
 const current=(await getPool().query('SELECT * FROM crm_tasks WHERE id=$1',[id])).rows[0];if(!current)return null;
 const assigned=Object.prototype.hasOwnProperty.call(x,'assignedTo')?await resolveUser(x.assignedTo):current.assigned_to;
 const status=x.status||current.status;
 const r=await getPool().query(`UPDATE crm_tasks SET title=$1,description=$2,task_type=$3,priority=$4,due_at=$5,assigned_to=$6,status=$7,completed_at=CASE WHEN $7='completed' THEN COALESCE(completed_at,NOW()) ELSE NULL END,updated_at=NOW() WHERE id=$8 RETURNING *`,
 [x.title||current.title,x.description??current.description,x.taskType||current.task_type,x.priority||current.priority,Object.prototype.hasOwnProperty.call(x,'dueAt')?(x.dueAt||null):current.due_at,assigned,status,id]);
 return r.rows[0];
}
async function deleteTask(id){return (await getPool().query('DELETE FROM crm_tasks WHERE id=$1',[id])).rowCount>0}
async function salesDashboard(){
 const db=getPool();
 const [stages,totals,tasks,monthly]=await Promise.all([
  db.query(`SELECT stage,COUNT(*)::int AS count,COALESCE(SUM(amount),0)::numeric AS amount,COALESCE(SUM(amount*probability/100),0)::numeric AS weighted FROM crm_deals GROUP BY stage ORDER BY stage`),
  db.query(`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE stage NOT IN ('won','lost'))::int AS open,COUNT(*) FILTER(WHERE stage='won')::int AS won,COUNT(*) FILTER(WHERE stage='lost')::int AS lost,COALESCE(SUM(amount) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS pipeline_value,COALESCE(SUM(amount) FILTER(WHERE stage='won' AND won_at>=date_trunc('month',NOW())),0)::numeric AS won_this_month,COALESCE(SUM(amount*probability/100) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS weighted_pipeline FROM crm_deals`),
  db.query(`SELECT COUNT(*) FILTER(WHERE status='open')::int AS open,COUNT(*) FILTER(WHERE status='open' AND due_at<NOW())::int AS overdue,COUNT(*) FILTER(WHERE status='completed' AND completed_at>=date_trunc('month',NOW()))::int AS completed_this_month FROM crm_tasks`),
  db.query(`SELECT date_trunc('month',won_at)::date AS month,COUNT(*)::int AS deals,COALESCE(SUM(amount),0)::numeric AS revenue FROM crm_deals WHERE stage='won' AND won_at>=NOW()-INTERVAL '6 months' GROUP BY 1 ORDER BY 1`)
 ]);
 return {stages:stages.rows,totals:totals.rows[0],tasks:tasks.rows[0],monthly:monthly.rows};
}

module.exports={list,create,update,remove,activities,addActivity,dashboard,timeline,listDeals,createDeal,updateDeal,deleteDeal,listTasks,createTask,updateTask,deleteTask,salesDashboard};
+values.length)}
 if(filters.owner&&filters.owner!=='all'){values.push(filters.owner);where.push(`d.owner_id::text=${values.length}`)}
 const r=await getPool().query(`SELECT d.*,c.name AS contact_name,c.company,u.username AS owner_username FROM crm_deals d JOIN crm_contacts c ON c.id=d.contact_id LEFT JOIN users u ON u.id=d.owner_id ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY d.updated_at DESC`,values);
 return r.rows;
}
async function createDeal(x,admin){
 if(!x.contactId||!String(x.title||'').trim())throw Object.assign(new Error('انتخاب مشتری و عنوان فرصت فروش الزامی است.'),{status:422});
 const amount=Number(x.amount||0),probability=Number(x.probability??20);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=await resolveUser(x.ownerId);
 const r=await getPool().query(`INSERT INTO crm_deals(contact_id,title,amount,currency,stage,probability,expected_close_date,owner_id,source,notes,created_by)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
 [x.contactId,String(x.title).trim(),amount,x.currency||'تومان',x.stage||'qualification',probability,x.expectedCloseDate||null,owner,x.source||'',x.notes||'',admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 await analytics.log({role:'admin',action:'crm_deal_created',entity:'crm_deal',entityId:r.rows[0].id,meta:{title:x.title,amount}});
 return r.rows[0];
}
async function updateDeal(id,x,admin){
 const current=(await getPool().query('SELECT * FROM crm_deals WHERE id=$1',[id])).rows[0];if(!current)return null;
 const amount=Number(x.amount??current.amount),probability=Number(x.probability??current.probability);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=Object.prototype.hasOwnProperty.call(x,'ownerId')?await resolveUser(x.ownerId):current.owner_id;
 const stage=x.stage||current.stage;
 const r=await getPool().query(`UPDATE crm_deals SET title=$1,amount=$2,currency=$3,stage=$4,probability=$5,expected_close_date=$6,owner_id=$7,source=$8,notes=$9,lost_reason=$10,won_at=CASE WHEN $4='won' THEN COALESCE(won_at,NOW()) WHEN $4<>'won' THEN NULL ELSE won_at END,updated_at=NOW() WHERE id=$11 RETURNING *`,
 [x.title||current.title,amount,x.currency||current.currency,stage,probability,Object.prototype.hasOwnProperty.call(x,'expectedCloseDate')?(x.expectedCloseDate||null):current.expected_close_date,owner,x.source??current.source,x.notes??current.notes,x.lostReason??current.lost_reason,id]);
 await analytics.log({role:'admin',action:'crm_deal_updated',entity:'crm_deal',entityId:id,meta:{stage}});
 return r.rows[0];
}
async function deleteDeal(id){return (await getPool().query('DELETE FROM crm_deals WHERE id=$1',[id])).rowCount>0}
async function listTasks(filters={}){
 const values=[];const where=[];
 if(filters.status&&filters.status!=='all'){values.push(filters.status);where.push(`t.status=${values.length}`)}
 if(filters.assignee&&filters.assignee!=='all'){values.push(filters.assignee);where.push(`t.assigned_to::text=${values.length}`)}
 const r=await getPool().query(`SELECT t.*,c.name AS contact_name,d.title AS deal_title,u.username AS assignee_username FROM crm_tasks t LEFT JOIN crm_contacts c ON c.id=t.contact_id LEFT JOIN crm_deals d ON d.id=t.deal_id LEFT JOIN users u ON u.id=t.assigned_to ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY CASE WHEN t.status='open' THEN 0 ELSE 1 END,t.due_at NULLS LAST,t.created_at DESC`,values);
 return r.rows;
}
async function createTask(x,admin){
 if(!String(x.title||'').trim()||(!x.contactId&&!x.dealId))throw Object.assign(new Error('عنوان وظیفه و اتصال آن به مشتری یا فرصت فروش الزامی است.'),{status:422});
 const assigned=await resolveUser(x.assignedTo);
 const r=await getPool().query(`INSERT INTO crm_tasks(contact_id,deal_id,title,description,task_type,priority,due_at,assigned_to,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
 [x.contactId||null,x.dealId||null,String(x.title).trim(),x.description||'',x.taskType||'followup',x.priority||'normal',x.dueAt||null,assigned,admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 if(x.contactId)await addActivity(x.contactId,{type:'task',subject:x.title,body:x.description||'',dueAt:x.dueAt||null},admin);
 return r.rows[0];
}
async function updateTask(id,x){
 const current=(await getPool().query('SELECT * FROM crm_tasks WHERE id=$1',[id])).rows[0];if(!current)return null;
 const assigned=Object.prototype.hasOwnProperty.call(x,'assignedTo')?await resolveUser(x.assignedTo):current.assigned_to;
 const status=x.status||current.status;
 const r=await getPool().query(`UPDATE crm_tasks SET title=$1,description=$2,task_type=$3,priority=$4,due_at=$5,assigned_to=$6,status=$7,completed_at=CASE WHEN $7='completed' THEN COALESCE(completed_at,NOW()) ELSE NULL END,updated_at=NOW() WHERE id=$8 RETURNING *`,
 [x.title||current.title,x.description??current.description,x.taskType||current.task_type,x.priority||current.priority,Object.prototype.hasOwnProperty.call(x,'dueAt')?(x.dueAt||null):current.due_at,assigned,status,id]);
 return r.rows[0];
}
async function deleteTask(id){return (await getPool().query('DELETE FROM crm_tasks WHERE id=$1',[id])).rowCount>0}
async function salesDashboard(){
 const db=getPool();
 const [stages,totals,tasks,monthly]=await Promise.all([
  db.query(`SELECT stage,COUNT(*)::int AS count,COALESCE(SUM(amount),0)::numeric AS amount,COALESCE(SUM(amount*probability/100),0)::numeric AS weighted FROM crm_deals GROUP BY stage ORDER BY stage`),
  db.query(`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE stage NOT IN ('won','lost'))::int AS open,COUNT(*) FILTER(WHERE stage='won')::int AS won,COUNT(*) FILTER(WHERE stage='lost')::int AS lost,COALESCE(SUM(amount) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS pipeline_value,COALESCE(SUM(amount) FILTER(WHERE stage='won' AND won_at>=date_trunc('month',NOW())),0)::numeric AS won_this_month,COALESCE(SUM(amount*probability/100) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS weighted_pipeline FROM crm_deals`),
  db.query(`SELECT COUNT(*) FILTER(WHERE status='open')::int AS open,COUNT(*) FILTER(WHERE status='open' AND due_at<NOW())::int AS overdue,COUNT(*) FILTER(WHERE status='completed' AND completed_at>=date_trunc('month',NOW()))::int AS completed_this_month FROM crm_tasks`),
  db.query(`SELECT date_trunc('month',won_at)::date AS month,COUNT(*)::int AS deals,COALESCE(SUM(amount),0)::numeric AS revenue FROM crm_deals WHERE stage='won' AND won_at>=NOW()-INTERVAL '6 months' GROUP BY 1 ORDER BY 1`)
 ]);
 return {stages:stages.rows,totals:totals.rows[0],tasks:tasks.rows[0],monthly:monthly.rows};
}

module.exports={list,create,update,remove,activities,addActivity,dashboard,timeline,listDeals,createDeal,updateDeal,deleteDeal,listTasks,createTask,updateTask,deleteTask,salesDashboard};
+values.length)}
 if(filters.assignee&&filters.assignee!=='all'){values.push(filters.assignee);where.push(`t.assigned_to::text=${values.length}`)}
 const r=await getPool().query(`SELECT t.*,c.name AS contact_name,d.title AS deal_title,u.username AS assignee_username FROM crm_tasks t LEFT JOIN crm_contacts c ON c.id=t.contact_id LEFT JOIN crm_deals d ON d.id=t.deal_id LEFT JOIN users u ON u.id=t.assigned_to ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY CASE WHEN t.status='open' THEN 0 ELSE 1 END,t.due_at NULLS LAST,t.created_at DESC`,values);
 return r.rows;
}
async function createTask(x,admin){
 if(!String(x.title||'').trim()||(!x.contactId&&!x.dealId))throw Object.assign(new Error('عنوان وظیفه و اتصال آن به مشتری یا فرصت فروش الزامی است.'),{status:422});
 const assigned=await resolveUser(x.assignedTo);
 const r=await getPool().query(`INSERT INTO crm_tasks(contact_id,deal_id,title,description,task_type,priority,due_at,assigned_to,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
 [x.contactId||null,x.dealId||null,String(x.title).trim(),x.description||'',x.taskType||'followup',x.priority||'normal',x.dueAt||null,assigned,admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 if(x.contactId)await addActivity(x.contactId,{type:'task',subject:x.title,body:x.description||'',dueAt:x.dueAt||null},admin);
 return r.rows[0];
}
async function updateTask(id,x){
 const current=(await getPool().query('SELECT * FROM crm_tasks WHERE id=$1',[id])).rows[0];if(!current)return null;
 const assigned=Object.prototype.hasOwnProperty.call(x,'assignedTo')?await resolveUser(x.assignedTo):current.assigned_to;
 const status=x.status||current.status;
 const r=await getPool().query(`UPDATE crm_tasks SET title=$1,description=$2,task_type=$3,priority=$4,due_at=$5,assigned_to=$6,status=$7,completed_at=CASE WHEN $7='completed' THEN COALESCE(completed_at,NOW()) ELSE NULL END,updated_at=NOW() WHERE id=$8 RETURNING *`,
 [x.title||current.title,x.description??current.description,x.taskType||current.task_type,x.priority||current.priority,Object.prototype.hasOwnProperty.call(x,'dueAt')?(x.dueAt||null):current.due_at,assigned,status,id]);
 return r.rows[0];
}
async function deleteTask(id){return (await getPool().query('DELETE FROM crm_tasks WHERE id=$1',[id])).rowCount>0}
async function salesDashboard(){
 const db=getPool();
 const [stages,totals,tasks,monthly]=await Promise.all([
  db.query(`SELECT stage,COUNT(*)::int AS count,COALESCE(SUM(amount),0)::numeric AS amount,COALESCE(SUM(amount*probability/100),0)::numeric AS weighted FROM crm_deals GROUP BY stage ORDER BY stage`),
  db.query(`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE stage NOT IN ('won','lost'))::int AS open,COUNT(*) FILTER(WHERE stage='won')::int AS won,COUNT(*) FILTER(WHERE stage='lost')::int AS lost,COALESCE(SUM(amount) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS pipeline_value,COALESCE(SUM(amount) FILTER(WHERE stage='won' AND won_at>=date_trunc('month',NOW())),0)::numeric AS won_this_month,COALESCE(SUM(amount*probability/100) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS weighted_pipeline FROM crm_deals`),
  db.query(`SELECT COUNT(*) FILTER(WHERE status='open')::int AS open,COUNT(*) FILTER(WHERE status='open' AND due_at<NOW())::int AS overdue,COUNT(*) FILTER(WHERE status='completed' AND completed_at>=date_trunc('month',NOW()))::int AS completed_this_month FROM crm_tasks`),
  db.query(`SELECT date_trunc('month',won_at)::date AS month,COUNT(*)::int AS deals,COALESCE(SUM(amount),0)::numeric AS revenue FROM crm_deals WHERE stage='won' AND won_at>=NOW()-INTERVAL '6 months' GROUP BY 1 ORDER BY 1`)
 ]);
 return {stages:stages.rows,totals:totals.rows[0],tasks:tasks.rows[0],monthly:monthly.rows};
}

module.exports={list,create,update,remove,activities,addActivity,dashboard,timeline,listDeals,createDeal,updateDeal,deleteDeal,listTasks,createTask,updateTask,deleteTask,salesDashboard};
+values.length)}
 if(filters.owner&&filters.owner!=='all'){values.push(filters.owner);where.push(`d.owner_id::text=${values.length}`)}
 const r=await getPool().query(`SELECT d.*,c.name AS contact_name,c.company,u.username AS owner_username FROM crm_deals d JOIN crm_contacts c ON c.id=d.contact_id LEFT JOIN users u ON u.id=d.owner_id ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY d.updated_at DESC`,values);
 return r.rows;
}
async function createDeal(x,admin){
 if(!x.contactId||!String(x.title||'').trim())throw Object.assign(new Error('انتخاب مشتری و عنوان فرصت فروش الزامی است.'),{status:422});
 const amount=Number(x.amount||0),probability=Number(x.probability??20);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=await resolveUser(x.ownerId);
 const r=await getPool().query(`INSERT INTO crm_deals(contact_id,title,amount,currency,stage,probability,expected_close_date,owner_id,source,notes,created_by)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
 [x.contactId,String(x.title).trim(),amount,x.currency||'تومان',x.stage||'qualification',probability,x.expectedCloseDate||null,owner,x.source||'',x.notes||'',admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 await analytics.log({role:'admin',action:'crm_deal_created',entity:'crm_deal',entityId:r.rows[0].id,meta:{title:x.title,amount}});
 return r.rows[0];
}
async function updateDeal(id,x,admin){
 const current=(await getPool().query('SELECT * FROM crm_deals WHERE id=$1',[id])).rows[0];if(!current)return null;
 const amount=Number(x.amount??current.amount),probability=Number(x.probability??current.probability);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=Object.prototype.hasOwnProperty.call(x,'ownerId')?await resolveUser(x.ownerId):current.owner_id;
 const stage=x.stage||current.stage;
 const r=await getPool().query(`UPDATE crm_deals SET title=$1,amount=$2,currency=$3,stage=$4,probability=$5,expected_close_date=$6,owner_id=$7,source=$8,notes=$9,lost_reason=$10,won_at=CASE WHEN $4='won' THEN COALESCE(won_at,NOW()) WHEN $4<>'won' THEN NULL ELSE won_at END,updated_at=NOW() WHERE id=$11 RETURNING *`,
 [x.title||current.title,amount,x.currency||current.currency,stage,probability,Object.prototype.hasOwnProperty.call(x,'expectedCloseDate')?(x.expectedCloseDate||null):current.expected_close_date,owner,x.source??current.source,x.notes??current.notes,x.lostReason??current.lost_reason,id]);
 await analytics.log({role:'admin',action:'crm_deal_updated',entity:'crm_deal',entityId:id,meta:{stage}});
 return r.rows[0];
}
async function deleteDeal(id){return (await getPool().query('DELETE FROM crm_deals WHERE id=$1',[id])).rowCount>0}
async function listTasks(filters={}){
 const values=[];const where=[];
 if(filters.status&&filters.status!=='all'){values.push(filters.status);where.push(`t.status=${values.length}`)}
 if(filters.assignee&&filters.assignee!=='all'){values.push(filters.assignee);where.push(`t.assigned_to::text=${values.length}`)}
 const r=await getPool().query(`SELECT t.*,c.name AS contact_name,d.title AS deal_title,u.username AS assignee_username FROM crm_tasks t LEFT JOIN crm_contacts c ON c.id=t.contact_id LEFT JOIN crm_deals d ON d.id=t.deal_id LEFT JOIN users u ON u.id=t.assigned_to ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY CASE WHEN t.status='open' THEN 0 ELSE 1 END,t.due_at NULLS LAST,t.created_at DESC`,values);
 return r.rows;
}
async function createTask(x,admin){
 if(!String(x.title||'').trim()||(!x.contactId&&!x.dealId))throw Object.assign(new Error('عنوان وظیفه و اتصال آن به مشتری یا فرصت فروش الزامی است.'),{status:422});
 const assigned=await resolveUser(x.assignedTo);
 const r=await getPool().query(`INSERT INTO crm_tasks(contact_id,deal_id,title,description,task_type,priority,due_at,assigned_to,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
 [x.contactId||null,x.dealId||null,String(x.title).trim(),x.description||'',x.taskType||'followup',x.priority||'normal',x.dueAt||null,assigned,admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 if(x.contactId)await addActivity(x.contactId,{type:'task',subject:x.title,body:x.description||'',dueAt:x.dueAt||null},admin);
 return r.rows[0];
}
async function updateTask(id,x){
 const current=(await getPool().query('SELECT * FROM crm_tasks WHERE id=$1',[id])).rows[0];if(!current)return null;
 const assigned=Object.prototype.hasOwnProperty.call(x,'assignedTo')?await resolveUser(x.assignedTo):current.assigned_to;
 const status=x.status||current.status;
 const r=await getPool().query(`UPDATE crm_tasks SET title=$1,description=$2,task_type=$3,priority=$4,due_at=$5,assigned_to=$6,status=$7,completed_at=CASE WHEN $7='completed' THEN COALESCE(completed_at,NOW()) ELSE NULL END,updated_at=NOW() WHERE id=$8 RETURNING *`,
 [x.title||current.title,x.description??current.description,x.taskType||current.task_type,x.priority||current.priority,Object.prototype.hasOwnProperty.call(x,'dueAt')?(x.dueAt||null):current.due_at,assigned,status,id]);
 return r.rows[0];
}
async function deleteTask(id){return (await getPool().query('DELETE FROM crm_tasks WHERE id=$1',[id])).rowCount>0}
async function salesDashboard(){
 const db=getPool();
 const [stages,totals,tasks,monthly]=await Promise.all([
  db.query(`SELECT stage,COUNT(*)::int AS count,COALESCE(SUM(amount),0)::numeric AS amount,COALESCE(SUM(amount*probability/100),0)::numeric AS weighted FROM crm_deals GROUP BY stage ORDER BY stage`),
  db.query(`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE stage NOT IN ('won','lost'))::int AS open,COUNT(*) FILTER(WHERE stage='won')::int AS won,COUNT(*) FILTER(WHERE stage='lost')::int AS lost,COALESCE(SUM(amount) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS pipeline_value,COALESCE(SUM(amount) FILTER(WHERE stage='won' AND won_at>=date_trunc('month',NOW())),0)::numeric AS won_this_month,COALESCE(SUM(amount*probability/100) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS weighted_pipeline FROM crm_deals`),
  db.query(`SELECT COUNT(*) FILTER(WHERE status='open')::int AS open,COUNT(*) FILTER(WHERE status='open' AND due_at<NOW())::int AS overdue,COUNT(*) FILTER(WHERE status='completed' AND completed_at>=date_trunc('month',NOW()))::int AS completed_this_month FROM crm_tasks`),
  db.query(`SELECT date_trunc('month',won_at)::date AS month,COUNT(*)::int AS deals,COALESCE(SUM(amount),0)::numeric AS revenue FROM crm_deals WHERE stage='won' AND won_at>=NOW()-INTERVAL '6 months' GROUP BY 1 ORDER BY 1`)
 ]);
 return {stages:stages.rows,totals:totals.rows[0],tasks:tasks.rows[0],monthly:monthly.rows};
}

module.exports={list,create,update,remove,activities,addActivity,dashboard,timeline,listDeals,createDeal,updateDeal,deleteDeal,listTasks,createTask,updateTask,deleteTask,salesDashboard};
+values.length)}
 const r=await getPool().query(`SELECT d.*,c.name AS contact_name,c.company,u.username AS owner_username FROM crm_deals d JOIN crm_contacts c ON c.id=d.contact_id LEFT JOIN users u ON u.id=d.owner_id ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY d.updated_at DESC`,values);
 return r.rows;
}
async function createDeal(x,admin){
 if(!x.contactId||!String(x.title||'').trim())throw Object.assign(new Error('انتخاب مشتری و عنوان فرصت فروش الزامی است.'),{status:422});
 const amount=Number(x.amount||0),probability=Number(x.probability??20);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=await resolveUser(x.ownerId);
 const r=await getPool().query(`INSERT INTO crm_deals(contact_id,title,amount,currency,stage,probability,expected_close_date,owner_id,source,notes,created_by)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
 [x.contactId,String(x.title).trim(),amount,x.currency||'تومان',x.stage||'qualification',probability,x.expectedCloseDate||null,owner,x.source||'',x.notes||'',admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 await analytics.log({role:'admin',action:'crm_deal_created',entity:'crm_deal',entityId:r.rows[0].id,meta:{title:x.title,amount}});
 return r.rows[0];
}
async function updateDeal(id,x,admin){
 const current=(await getPool().query('SELECT * FROM crm_deals WHERE id=$1',[id])).rows[0];if(!current)return null;
 const amount=Number(x.amount??current.amount),probability=Number(x.probability??current.probability);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=Object.prototype.hasOwnProperty.call(x,'ownerId')?await resolveUser(x.ownerId):current.owner_id;
 const stage=x.stage||current.stage;
 const r=await getPool().query(`UPDATE crm_deals SET title=$1,amount=$2,currency=$3,stage=$4,probability=$5,expected_close_date=$6,owner_id=$7,source=$8,notes=$9,lost_reason=$10,won_at=CASE WHEN $4='won' THEN COALESCE(won_at,NOW()) WHEN $4<>'won' THEN NULL ELSE won_at END,updated_at=NOW() WHERE id=$11 RETURNING *`,
 [x.title||current.title,amount,x.currency||current.currency,stage,probability,Object.prototype.hasOwnProperty.call(x,'expectedCloseDate')?(x.expectedCloseDate||null):current.expected_close_date,owner,x.source??current.source,x.notes??current.notes,x.lostReason??current.lost_reason,id]);
 await analytics.log({role:'admin',action:'crm_deal_updated',entity:'crm_deal',entityId:id,meta:{stage}});
 return r.rows[0];
}
async function deleteDeal(id){return (await getPool().query('DELETE FROM crm_deals WHERE id=$1',[id])).rowCount>0}
async function listTasks(filters={}){
 const values=[];const where=[];
 if(filters.status&&filters.status!=='all'){values.push(filters.status);where.push(`t.status=${values.length}`)}
 if(filters.assignee&&filters.assignee!=='all'){values.push(filters.assignee);where.push(`t.assigned_to::text=${values.length}`)}
 const r=await getPool().query(`SELECT t.*,c.name AS contact_name,d.title AS deal_title,u.username AS assignee_username FROM crm_tasks t LEFT JOIN crm_contacts c ON c.id=t.contact_id LEFT JOIN crm_deals d ON d.id=t.deal_id LEFT JOIN users u ON u.id=t.assigned_to ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY CASE WHEN t.status='open' THEN 0 ELSE 1 END,t.due_at NULLS LAST,t.created_at DESC`,values);
 return r.rows;
}
async function createTask(x,admin){
 if(!String(x.title||'').trim()||(!x.contactId&&!x.dealId))throw Object.assign(new Error('عنوان وظیفه و اتصال آن به مشتری یا فرصت فروش الزامی است.'),{status:422});
 const assigned=await resolveUser(x.assignedTo);
 const r=await getPool().query(`INSERT INTO crm_tasks(contact_id,deal_id,title,description,task_type,priority,due_at,assigned_to,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
 [x.contactId||null,x.dealId||null,String(x.title).trim(),x.description||'',x.taskType||'followup',x.priority||'normal',x.dueAt||null,assigned,admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 if(x.contactId)await addActivity(x.contactId,{type:'task',subject:x.title,body:x.description||'',dueAt:x.dueAt||null},admin);
 return r.rows[0];
}
async function updateTask(id,x){
 const current=(await getPool().query('SELECT * FROM crm_tasks WHERE id=$1',[id])).rows[0];if(!current)return null;
 const assigned=Object.prototype.hasOwnProperty.call(x,'assignedTo')?await resolveUser(x.assignedTo):current.assigned_to;
 const status=x.status||current.status;
 const r=await getPool().query(`UPDATE crm_tasks SET title=$1,description=$2,task_type=$3,priority=$4,due_at=$5,assigned_to=$6,status=$7,completed_at=CASE WHEN $7='completed' THEN COALESCE(completed_at,NOW()) ELSE NULL END,updated_at=NOW() WHERE id=$8 RETURNING *`,
 [x.title||current.title,x.description??current.description,x.taskType||current.task_type,x.priority||current.priority,Object.prototype.hasOwnProperty.call(x,'dueAt')?(x.dueAt||null):current.due_at,assigned,status,id]);
 return r.rows[0];
}
async function deleteTask(id){return (await getPool().query('DELETE FROM crm_tasks WHERE id=$1',[id])).rowCount>0}
async function salesDashboard(){
 const db=getPool();
 const [stages,totals,tasks,monthly]=await Promise.all([
  db.query(`SELECT stage,COUNT(*)::int AS count,COALESCE(SUM(amount),0)::numeric AS amount,COALESCE(SUM(amount*probability/100),0)::numeric AS weighted FROM crm_deals GROUP BY stage ORDER BY stage`),
  db.query(`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE stage NOT IN ('won','lost'))::int AS open,COUNT(*) FILTER(WHERE stage='won')::int AS won,COUNT(*) FILTER(WHERE stage='lost')::int AS lost,COALESCE(SUM(amount) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS pipeline_value,COALESCE(SUM(amount) FILTER(WHERE stage='won' AND won_at>=date_trunc('month',NOW())),0)::numeric AS won_this_month,COALESCE(SUM(amount*probability/100) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS weighted_pipeline FROM crm_deals`),
  db.query(`SELECT COUNT(*) FILTER(WHERE status='open')::int AS open,COUNT(*) FILTER(WHERE status='open' AND due_at<NOW())::int AS overdue,COUNT(*) FILTER(WHERE status='completed' AND completed_at>=date_trunc('month',NOW()))::int AS completed_this_month FROM crm_tasks`),
  db.query(`SELECT date_trunc('month',won_at)::date AS month,COUNT(*)::int AS deals,COALESCE(SUM(amount),0)::numeric AS revenue FROM crm_deals WHERE stage='won' AND won_at>=NOW()-INTERVAL '6 months' GROUP BY 1 ORDER BY 1`)
 ]);
 return {stages:stages.rows,totals:totals.rows[0],tasks:tasks.rows[0],monthly:monthly.rows};
}

module.exports={list,create,update,remove,activities,addActivity,dashboard,timeline,listDeals,createDeal,updateDeal,deleteDeal,listTasks,createTask,updateTask,deleteTask,salesDashboard};
+values.length)}
 if(filters.owner&&filters.owner!=='all'){values.push(filters.owner);where.push(`d.owner_id::text=${values.length}`)}
 const r=await getPool().query(`SELECT d.*,c.name AS contact_name,c.company,u.username AS owner_username FROM crm_deals d JOIN crm_contacts c ON c.id=d.contact_id LEFT JOIN users u ON u.id=d.owner_id ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY d.updated_at DESC`,values);
 return r.rows;
}
async function createDeal(x,admin){
 if(!x.contactId||!String(x.title||'').trim())throw Object.assign(new Error('انتخاب مشتری و عنوان فرصت فروش الزامی است.'),{status:422});
 const amount=Number(x.amount||0),probability=Number(x.probability??20);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=await resolveUser(x.ownerId);
 const r=await getPool().query(`INSERT INTO crm_deals(contact_id,title,amount,currency,stage,probability,expected_close_date,owner_id,source,notes,created_by)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
 [x.contactId,String(x.title).trim(),amount,x.currency||'تومان',x.stage||'qualification',probability,x.expectedCloseDate||null,owner,x.source||'',x.notes||'',admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 await analytics.log({role:'admin',action:'crm_deal_created',entity:'crm_deal',entityId:r.rows[0].id,meta:{title:x.title,amount}});
 return r.rows[0];
}
async function updateDeal(id,x,admin){
 const current=(await getPool().query('SELECT * FROM crm_deals WHERE id=$1',[id])).rows[0];if(!current)return null;
 const amount=Number(x.amount??current.amount),probability=Number(x.probability??current.probability);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=Object.prototype.hasOwnProperty.call(x,'ownerId')?await resolveUser(x.ownerId):current.owner_id;
 const stage=x.stage||current.stage;
 const r=await getPool().query(`UPDATE crm_deals SET title=$1,amount=$2,currency=$3,stage=$4,probability=$5,expected_close_date=$6,owner_id=$7,source=$8,notes=$9,lost_reason=$10,won_at=CASE WHEN $4='won' THEN COALESCE(won_at,NOW()) WHEN $4<>'won' THEN NULL ELSE won_at END,updated_at=NOW() WHERE id=$11 RETURNING *`,
 [x.title||current.title,amount,x.currency||current.currency,stage,probability,Object.prototype.hasOwnProperty.call(x,'expectedCloseDate')?(x.expectedCloseDate||null):current.expected_close_date,owner,x.source??current.source,x.notes??current.notes,x.lostReason??current.lost_reason,id]);
 await analytics.log({role:'admin',action:'crm_deal_updated',entity:'crm_deal',entityId:id,meta:{stage}});
 return r.rows[0];
}
async function deleteDeal(id){return (await getPool().query('DELETE FROM crm_deals WHERE id=$1',[id])).rowCount>0}
async function listTasks(filters={}){
 const values=[];const where=[];
 if(filters.status&&filters.status!=='all'){values.push(filters.status);where.push(`t.status=${values.length}`)}
 if(filters.assignee&&filters.assignee!=='all'){values.push(filters.assignee);where.push(`t.assigned_to::text=${values.length}`)}
 const r=await getPool().query(`SELECT t.*,c.name AS contact_name,d.title AS deal_title,u.username AS assignee_username FROM crm_tasks t LEFT JOIN crm_contacts c ON c.id=t.contact_id LEFT JOIN crm_deals d ON d.id=t.deal_id LEFT JOIN users u ON u.id=t.assigned_to ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY CASE WHEN t.status='open' THEN 0 ELSE 1 END,t.due_at NULLS LAST,t.created_at DESC`,values);
 return r.rows;
}
async function createTask(x,admin){
 if(!String(x.title||'').trim()||(!x.contactId&&!x.dealId))throw Object.assign(new Error('عنوان وظیفه و اتصال آن به مشتری یا فرصت فروش الزامی است.'),{status:422});
 const assigned=await resolveUser(x.assignedTo);
 const r=await getPool().query(`INSERT INTO crm_tasks(contact_id,deal_id,title,description,task_type,priority,due_at,assigned_to,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
 [x.contactId||null,x.dealId||null,String(x.title).trim(),x.description||'',x.taskType||'followup',x.priority||'normal',x.dueAt||null,assigned,admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 if(x.contactId)await addActivity(x.contactId,{type:'task',subject:x.title,body:x.description||'',dueAt:x.dueAt||null},admin);
 return r.rows[0];
}
async function updateTask(id,x){
 const current=(await getPool().query('SELECT * FROM crm_tasks WHERE id=$1',[id])).rows[0];if(!current)return null;
 const assigned=Object.prototype.hasOwnProperty.call(x,'assignedTo')?await resolveUser(x.assignedTo):current.assigned_to;
 const status=x.status||current.status;
 const r=await getPool().query(`UPDATE crm_tasks SET title=$1,description=$2,task_type=$3,priority=$4,due_at=$5,assigned_to=$6,status=$7,completed_at=CASE WHEN $7='completed' THEN COALESCE(completed_at,NOW()) ELSE NULL END,updated_at=NOW() WHERE id=$8 RETURNING *`,
 [x.title||current.title,x.description??current.description,x.taskType||current.task_type,x.priority||current.priority,Object.prototype.hasOwnProperty.call(x,'dueAt')?(x.dueAt||null):current.due_at,assigned,status,id]);
 return r.rows[0];
}
async function deleteTask(id){return (await getPool().query('DELETE FROM crm_tasks WHERE id=$1',[id])).rowCount>0}
async function salesDashboard(){
 const db=getPool();
 const [stages,totals,tasks,monthly]=await Promise.all([
  db.query(`SELECT stage,COUNT(*)::int AS count,COALESCE(SUM(amount),0)::numeric AS amount,COALESCE(SUM(amount*probability/100),0)::numeric AS weighted FROM crm_deals GROUP BY stage ORDER BY stage`),
  db.query(`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE stage NOT IN ('won','lost'))::int AS open,COUNT(*) FILTER(WHERE stage='won')::int AS won,COUNT(*) FILTER(WHERE stage='lost')::int AS lost,COALESCE(SUM(amount) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS pipeline_value,COALESCE(SUM(amount) FILTER(WHERE stage='won' AND won_at>=date_trunc('month',NOW())),0)::numeric AS won_this_month,COALESCE(SUM(amount*probability/100) FILTER(WHERE stage NOT IN ('won','lost')),0)::numeric AS weighted_pipeline FROM crm_deals`),
  db.query(`SELECT COUNT(*) FILTER(WHERE status='open')::int AS open,COUNT(*) FILTER(WHERE status='open' AND due_at<NOW())::int AS overdue,COUNT(*) FILTER(WHERE status='completed' AND completed_at>=date_trunc('month',NOW()))::int AS completed_this_month FROM crm_tasks`),
  db.query(`SELECT date_trunc('month',won_at)::date AS month,COUNT(*)::int AS deals,COALESCE(SUM(amount),0)::numeric AS revenue FROM crm_deals WHERE stage='won' AND won_at>=NOW()-INTERVAL '6 months' GROUP BY 1 ORDER BY 1`)
 ]);
 return {stages:stages.rows,totals:totals.rows[0],tasks:tasks.rows[0],monthly:monthly.rows};
}

module.exports={list,create,update,remove,activities,addActivity,dashboard,timeline,listDeals,createDeal,updateDeal,deleteDeal,listTasks,createTask,updateTask,deleteTask,salesDashboard};
