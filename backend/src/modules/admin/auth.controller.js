const crypto=require('crypto');
const auth=require('../auth/auth.service');
function equal(a,b){const x=Buffer.from(String(a||''));const y=Buffer.from(String(b||''));return x.length===y.length&&crypto.timingSafeEqual(x,y)}
exports.login=(req,res)=>{
  const {password}=req.body||{};
  const configuredHash=String(process.env.ADMIN_PASSWORD_HASH||'').trim();
  const configuredPassword=String(process.env.ADMIN_PASSWORD||'');
  if(!configuredHash&&!configuredPassword)return res.status(503).json({success:false,message:'رمز مدیریت در تنظیمات سرور تعریف نشده است؛ ADMIN_PASSWORD یا ADMIN_PASSWORD_HASH را در فایل .env تنظیم کنید.'});
  const valid=configuredHash?auth.verifyPassword(password,configuredHash):equal(password,configuredPassword);
  if(!valid)return res.status(401).json({success:false,message:'رمز عبور نادرست است'});
  res.json({success:true,token:auth.signAdminToken(),expiresIn:8*60*60});
};
