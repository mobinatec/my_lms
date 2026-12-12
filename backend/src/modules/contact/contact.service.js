const { getPool } = require('../../infra/database');
const notifications=require('../notifications/notifications.service');
async function create({name,phone,email,subject,message,landingPage,utmSource,utmMedium,utmCampaign,source}) {
  const id=`sub_${Date.now()}`;
  const trackingCode=`REQ-${Date.now().toString(36).toUpperCase()}`;
  const r=await getPool().query(`INSERT INTO contact_submissions(id,name,phone,email,subject,message,tracking_code) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id,name,phone,email,subject,message,tracking_code AS "trackingCode",created_at AS "createdAt"`,[id,name,phone,email||null,subject||'درخواست عمومی',message,trackingCode]);
  const row=r.rows[0];
  // Best-effort CRM capture; a CRM sync failure must not block the public contact form.
  try {
    const pool=getPool();
    const existing=await pool.query(
      `SELECT id FROM crm_contacts WHERE ($1<>'' AND phone=$1) OR ($2<>'' AND LOWER(email)=LOWER($2)) ORDER BY updated_at DESC LIMIT 1`,
      [String(phone||'').trim(),String(email||'').trim()]
    );
    const leadSource=String(source||(landingPage?'landing_page':'contact_form')).slice(0,80);
    const landing=String(landingPage||'').slice(0,300);
    const utm=[String(utmSource||'').slice(0,180),String(utmMedium||'').slice(0,180),String(utmCampaign||'').slice(0,180)];
    if(existing.rowCount){
      await pool.query(`UPDATE crm_contacts SET updated_at=NOW(),last_contacted_at=NOW(),landing_page=CASE WHEN landing_page='' THEN $2 ELSE landing_page END,utm_source=CASE WHEN utm_source='' THEN $3 ELSE utm_source END,utm_medium=CASE WHEN utm_medium='' THEN $4 ELSE utm_medium END,utm_campaign=CASE WHEN utm_campaign='' THEN $5 ELSE utm_campaign END WHERE id=$1`,
        [existing.rows[0].id,landing,...utm]);
      await pool.query(`INSERT INTO crm_activities(contact_id,type,subject,body) VALUES($1,'note',$2,$3)`,
        [existing.rows[0].id,'درخواست جدید از وب‌سایت','موضوع: '+String(subject||'درخواست عمومی')+'\\nصفحه ورودی: '+(landing||'نامشخص')+'\\nمتن درخواست: '+String(message||'')]);
      await pool.query(`INSERT INTO crm_tasks(contact_id,title,description,task_type,priority,due_at) VALUES($1,'پیگیری درخواست جدید',$2,'followup','high',NOW()+INTERVAL '1 day')`,[existing.rows[0].id,String(subject||'درخواست جدید از وب‌سایت')]);
    }else{
      const lead=await pool.query(`INSERT INTO crm_contacts(name,phone,email,type,status,source,notes,landing_page,utm_source,utm_medium,utm_campaign,first_touch_at,last_contacted_at,lead_score)
        VALUES($1,$2,$3,'lead','new',$4,$5,$6,$7,$8,$9,NOW(),NOW(),10) RETURNING id`,
        [String(name||'').slice(0,180),String(phone||'').slice(0,80),String(email||'').slice(0,220),leadSource,
         'موضوع: '+String(subject||'درخواست عمومی')+'\\n'+String(message||''),landing,...utm]);
      await pool.query(`INSERT INTO crm_activities(contact_id,type,subject,body) VALUES($1,'note','سرنخ جدید از وب‌سایت',$2)`,
        [lead.rows[0].id,'درخواست از '+(landing||'فرم تماس سایت')+'\\nموضوع: '+String(subject||'درخواست عمومی')]);
      await pool.query(`INSERT INTO crm_tasks(contact_id,title,description,task_type,priority,due_at) VALUES($1,'تماس اولیه با سرنخ جدید',$2,'followup','high',NOW()+INTERVAL '1 day')`,[lead.rows[0].id,String(subject||'درخواست جدید از وب‌سایت')]);
    }
  } catch(error) {
    console.error('CRM lead capture failed for contact submission:',error.message);
  }

  if(phone||email){const data={trackingCode,relatedType:'contact',relatedId:id};if(phone)await notifications.queue({channel:'sms',eventKey:'contact.received',recipient:phone,data});if(email)await notifications.queue({channel:'email',eventKey:'contact.received.email',recipient:email,data});}
  return row;
}
async function loadAll(){const r=await getPool().query(`SELECT id,name,phone,email,subject,message,created_at AS "createdAt" FROM contact_submissions ORDER BY created_at DESC`);return r.rows;}
module.exports={create,loadAll};
