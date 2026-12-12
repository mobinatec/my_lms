const express=require('express');
const s=require('./siteSettings.service');
const contentStore=require('../../db/contentStore');
const r=express.Router();
r.get('/',async(req,res,next)=>{try{res.json({success:true,data:await s.get()})}catch(e){next(e)}});
r.get('/pages/:slug',async(req,res,next)=>{try{const slug=String(req.params.slug||'').trim().toLowerCase();if(!/^[a-z0-9-]{2,100}$/.test(slug))return res.status(400).json({success:false,message:'شناسه صفحه معتبر نیست'});const page=await contentStore.get('pages',slug);res.json({success:true,data:page?(page.published===true&&page.status!=='draft'?page:{slug:page.slug,published:false,status:'draft'}):null})}catch(e){next(e)}});
module.exports=r;
