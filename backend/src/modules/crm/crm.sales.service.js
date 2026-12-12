const {getPool}=require('../../infra/database');
const analytics=require('../analytics/analytics.service');

async function resolveUser(id){
 if(!id)return null;
 const r=await getPool().query('SELECT id FROM users WHERE id::text=$1 OR legacy_id=$1 LIMIT 1',[id]);
 return r.rows[0]?.id||null;
}
async function listDeals(){
 const r=await getPool().query(`SELECT d.*,c.name AS contact_name,c.company,u.username AS owner_username FROM crm_deals d JOIN crm_contacts c ON c.id=d.contact_id LEFT JOIN users u ON u.id=d.owner_id ORDER BY d.updated_at DESC`);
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
async function updateDeal(id,x){
 const current=(await getPool().query('SELECT * FROM crm_deals WHERE id=$1',[id])).rows[0];if(!current)return null;
 const amount=Number(x.amount??current.amount),probability=Number(x.probability??current.probability);
 if(!Number.isFinite(amount)||amount<0||!Number.isInteger(probability)||probability<0||probability>100)throw Object.assign(new Error('مبلغ یا احتمال موفقیت معتبر نیست.'),{status:422});
 const owner=Object.prototype.hasOwnProperty.call(x,'ownerId')?await resolveUser(x.ownerId):current.owner_id;
 const stage=x.stage||current.stage;
 const expected=Object.prototype.hasOwnProperty.call(x,'expectedCloseDate')?(x.expectedCloseDate||null):current.expected_close_date;
 const r=await getPool().query(`UPDATE crm_deals SET title=$1,amount=$2,currency=$3,stage=$4,probability=$5,expected_close_date=$6,owner_id=$7,source=$8,notes=$9,lost_reason=$10,won_at=CASE WHEN $4='won' THEN COALESCE(won_at,NOW()) ELSE NULL END,updated_at=NOW() WHERE id=$11 RETURNING *`,
 [x.title||current.title,amount,x.currency||current.currency,stage,probability,expected,owner,x.source??current.source,x.notes??current.notes,x.lostReason??current.lost_reason,id]);
 await analytics.log({role:'admin',action:'crm_deal_updated',entity:'crm_deal',entityId:id,meta:{stage}});
 return r.rows[0];
}
async function deleteDeal(id){return (await getPool().query('DELETE FROM crm_deals WHERE id=$1',[id])).rowCount>0}
async function listTasks(){
 const r=await getPool().query(`SELECT t.*,c.name AS contact_name,d.title AS deal_title,u.username AS assignee_username FROM crm_tasks t LEFT JOIN crm_contacts c ON c.id=t.contact_id LEFT JOIN crm_deals d ON d.id=t.deal_id LEFT JOIN users u ON u.id=t.assigned_to ORDER BY CASE WHEN t.status='open' THEN 0 ELSE 1 END,t.due_at NULLS LAST,t.created_at DESC`);
 return r.rows;
}
async function createTask(x,admin){
 if(!String(x.title||'').trim()||(!x.contactId&&!x.dealId))throw Object.assign(new Error('عنوان وظیفه و اتصال آن به مشتری یا فرصت فروش الزامی است.'),{status:422});
 const assigned=await resolveUser(x.assignedTo);
 const r=await getPool().query(`INSERT INTO crm_tasks(contact_id,deal_id,title,description,task_type,priority,due_at,assigned_to,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
 [x.contactId||null,x.dealId||null,String(x.title).trim(),x.description||'',x.taskType||'followup',x.priority||'normal',x.dueAt||null,assigned,admin?.id&&admin.id!=='admin-token'?admin.id:null]);
 if(x.contactId)await require('./crm.service').addActivity(x.contactId,{type:'task',subject:x.title,body:x.description||'',dueAt:x.dueAt||null},admin);
 return r.rows[0];
}
async function updateTask(id,x){
 const current=(await getPool().query('SELECT * FROM crm_tasks WHERE id=$1',[id])).rows[0];if(!current)return null;
 const assigned=Object.prototype.hasOwnProperty.call(x,'assignedTo')?await resolveUser(x.assignedTo):current.assigned_to;
 const status=x.status||current.status;
 const dueAt=Object.prototype.hasOwnProperty.call(x,'dueAt')?(x.dueAt||null):current.due_at;
 const r=await getPool().query(`UPDATE crm_tasks SET title=$1,description=$2,task_type=$3,priority=$4,due_at=$5,assigned_to=$6,status=$7,completed_at=CASE WHEN $7='completed' THEN COALESCE(completed_at,NOW()) ELSE NULL END,updated_at=NOW() WHERE id=$8 RETURNING *`,
 [x.title||current.title,x.description??current.description,x.taskType||current.task_type,x.priority||current.priority,dueAt,assigned,status,id]);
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
async function timelineExtras(contactId){
 const db=getPool();
 const [deals,contracts]=await Promise.all([
  db.query(`SELECT id,'deal' AS source,title AS subject,('مبلغ: '||amount::text||' '||currency||' · مرحله: '||stage) AS body,stage AS status,created_at,NULL::timestamptz AS due_at,NULL::timestamptz AS completed_at,NULL::text AS author FROM crm_deals WHERE contact_id=$1`,[contactId]),
  db.query(`SELECT id,'contract' AS source,title AS subject,('مبلغ: '||amount::text||' '||currency||' · وضعیت: '||status) AS body,status,created_at,NULL::timestamptz AS due_at,NULL::timestamptz AS completed_at,NULL::text AS author FROM contracts WHERE contact_id=$1`,[contactId])
 ]);
 return [...deals.rows,...contracts.rows];
}
module.exports={listDeals,createDeal,updateDeal,deleteDeal,listTasks,createTask,updateTask,deleteTask,salesDashboard,timelineExtras};
