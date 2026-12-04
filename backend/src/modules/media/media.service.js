const fs=require('fs');
const path=require('path');
const crypto=require('crypto');
const MEDIA_DIR=process.env.MEDIA_DIR||'/app/media';
function safeName(name){return String(name||'video').replace(/[^a-zA-Z0-9._-]/g,'_').slice(-120)}
function ensure(){fs.mkdirSync(MEDIA_DIR,{recursive:true})}
function saveUpload(file){
  ensure();
  const ext=path.extname(file.originalname||'').toLowerCase()||'.bin';
  const id=crypto.randomUUID();
  const filename=`${id}${ext}`;
  const target=path.join(MEDIA_DIR,filename);
  try {
    // Multer stores uploads in /tmp, which is a tmpfs in the production
    // container while MEDIA_DIR is a bind mount. renameSync() can therefore
    // fail with EXDEV (cross-device rename). Copy first, then remove temp.
    fs.copyFileSync(file.path,target);
    fs.unlinkSync(file.path);
  } catch (error) {
    try { if(fs.existsSync(target)) fs.unlinkSync(target); } catch {}
    try { if(fs.existsSync(file.path)) fs.unlinkSync(file.path); } catch {}
    throw error;
  }
  return {id,filename,originalName:file.originalname,size:file.size,mime:file.mimetype,url:`/api/media/source/${filename}`};
}
function filePath(filename){const clean=path.basename(filename);return path.join(MEDIA_DIR,clean)}
module.exports={MEDIA_DIR,safeName,saveUpload,filePath};
