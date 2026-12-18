const { all, get, save, remove } = require('../../db/contentStore');
const { getPool } = require('../../infra/database');
function normalize(item){return {...item,courseType:item.courseType||((item.plans||[]).some(p=>p.free===true||p.key==='basic')?'free':'paid'),plans:(item.plans||[]).map(p=>({...p,guestAllowed:p.guestAllowed!==false,free:p.free===true||p.key==='basic'}))}}
async function getAll({level}={}){return (await all('courses',{level})).map(normalize)}
async function getById(id){const item=await get('courses',id);return item?normalize(item):null}
async function create(item){return save('courses',normalize({...item,id:item.id||`c_${Date.now()}`}))}
async function update(id,payload){const old=await getById(id);if(!old)return null;return save('courses',normalize({...old,...payload,id}))}
async function removeCourse(id){return remove('courses',id)}
async function removeLesson(courseId, lessonId) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const courseResult = await client.query(
      "SELECT payload FROM content_items WHERE content_type='courses' AND id=$1 FOR UPDATE",
      [String(courseId)]
    );
    if (!courseResult.rowCount) { await client.query('ROLLBACK'); return false; }
    const payload = courseResult.rows[0].payload && typeof courseResult.rows[0].payload === 'object'
      ? courseResult.rows[0].payload : {};
    const lessons = Array.isArray(payload.lessons) ? payload.lessons : [];
    const exists = lessons.some((lesson, index) =>
      String(lesson?.id || `${courseId}_lesson_${index + 1}`) === String(lessonId)
    );
    const row = await client.query(
      'SELECT id FROM lessons WHERE id=$1 AND course_id=$2 FOR UPDATE',
      [String(lessonId), String(courseId)]
    );
    if (!exists && !row.rowCount) { await client.query('ROLLBACK'); return false; }
    payload.lessons = lessons.filter((lesson, index) =>
      String(lesson?.id || `${courseId}_lesson_${index + 1}`) !== String(lessonId)
    );
    await client.query(
      "UPDATE content_items SET payload=$2::jsonb,updated_at=NOW() WHERE content_type='courses' AND id=$1",
      [String(courseId), JSON.stringify(payload)]
    );
    await client.query('UPDATE courses SET metadata=$2::jsonb,updated_at=NOW() WHERE id=$1',
      [String(courseId), JSON.stringify(payload)]);
    await client.query('DELETE FROM lesson_progress WHERE lesson_id=$1', [String(lessonId)]);
    const historyTable = await client.query("SELECT to_regclass('public.media_attachment_history') AS name");
    if (historyTable.rows[0]?.name) await client.query('DELETE FROM media_attachment_history WHERE lesson_id=$1', [String(lessonId)]);
    await client.query('DELETE FROM lessons WHERE id=$1 AND course_id=$2', [String(lessonId), String(courseId)]);
    await client.query('COMMIT');
    return true;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
module.exports={getAll,getById,create,update,remove:removeCourse,removeLesson};
