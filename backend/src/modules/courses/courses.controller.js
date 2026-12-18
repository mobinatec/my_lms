const asyncHandler = require('../../utils/asyncHandler');
const service = require('./courses.service');
const auth = require('../auth/auth.service');
const subscriptions = require('../subscriptions/subscriptions.service');
async function requestUser(req){const token=(req.headers.authorization||'').replace(/^Bearer\\s+/,'').trim();return token?auth.me(token):null;}
const list = asyncHandler(async (req,res)=>{const {level}=req.query;const user=await requestUser(req);const courses=await service.getAll({level});const data=user?courses:courses.map(course=>({...course,lessons:(course.lessons||[]).filter(lesson=>lesson?.free===true)}));res.json({success:true,count:data.length,data})});
const getOne = asyncHandler(async (req,res)=>{const item=await await service.getById(req.params.id);if(!item)return res.status(404).json({success:false,message:'دوره یافت نشد'});const token=(req.headers.authorization||'').replace(/^Bearer\s+/,'');const user=token?await auth.me(token):null;const access=await subscriptions.accessForCourse(user?.id,item);res.json({success:true,data:{...item,access}})});
module.exports={list,getOne};
