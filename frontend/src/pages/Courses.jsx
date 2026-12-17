import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { normalizeSiteSettings } from '../utils/normalizeSiteSettings.js';
import CourseCard from '../components/CourseCard.jsx';
import Pagination from '../components/Pagination.jsx';
import { getCourses,getSiteSettings } from '../api/client.js';

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true); const [settings,setSettings]=useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(9);
  const location = useLocation();
  const pageItems = courses.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    getSiteSettings().then((value) => setSettings(normalizeSiteSettings(value))).catch(()=>{});
    getCourses().then((data) => { setCourses(data); setPage(1); }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (location.hash !== '#learning-path') return undefined;

    let firstFrame;
    let secondFrame;
    const alignLearningPath = () => {
      const target = document.getElementById('learning-path');
      if (!target) return;
      const header = document.querySelector('.site-header');
      const headerHeight = header?.getBoundingClientRect().height || 0;
      const breathingRoom = 20;
      const top = window.scrollY + target.getBoundingClientRect().top - headerHeight - breathingRoom;
      window.scrollTo({ top: Math.max(0, top), left: 0, behavior: 'smooth' });
    };

    // Wait for the route and sticky header layout to settle before measuring.
    firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(alignLearningPath);
    });

    return () => {
      cancelAnimationFrame(firstFrame);
      if (secondFrame) cancelAnimationFrame(secondFrame);
    };
  }, [location.pathname, location.hash]);

  return (
    <>
      <div className="page-header">
        <div className="container">
          <h1>{settings?.content?.courses?.title || 'آموزش برنامه‌نویسی'}</h1>
          <p>{settings?.content?.courses?.description || 'دوره‌های آموزش برنامه‌نویسی مبینا فناوران با تمرین و پروژه عملی طراحی شده‌اند؛ این آموزش‌ها در کنار خدمات اصلی طراحی سایت و توسعه نرم‌افزار اختصاصی ارائه می‌شوند.'}</p>
        </div>
      </div>

      <section className="section course-intro-section">
        <div className="container">
          <div id="learning-path" className="course-intro card" style={{ scrollMarginTop: 'calc(var(--site-header-height, 88px) + 20px)' }}>
            <div><span className="eyebrow">{settings?.content?.courses?.introEyebrow || 'آموزش برنامه‌نویسی در مبینا فناوران'}</span><h2>{settings?.content?.courses?.introTitle || 'مسیر یادگیری واقعی، از شروع تا ساخت پروژه'}</h2><p>{settings?.content?.courses?.introDescription || 'دوره‌ها با درس‌های مرحله‌ای، تمرین، پروژه و امکان ارتباط با مدرس طراحی شده‌اند. برای شروع، یک دوره رایگان برای مهمان‌ها در دسترس است و برای مسیرهای پیشرفته می‌توانید پلن مناسب خود را انتخاب کنید.'}</p></div>
            <div className="course-intro-points"><span>✓ {settings?.content?.courses?.point1 || 'دوره رایگان برای مهمان'}</span><span>✓ {settings?.content?.courses?.point2 || 'مسیرهای مقدماتی تا پیشرفته'}</span><span>✓ {settings?.content?.courses?.point3 || 'تمرین و پروژه عملی'}</span></div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {loading ? (
            <p className="state-msg">{settings?.content?.courses?.loading || 'در حال بارگذاری دوره‌ها...'}</p>
          ) : (
            <div className="grid grid-3">
              {pageItems.map((c) => (
                <CourseCard key={c.id} course={c} />
              ))}
            </div>
          )}
          {!loading && <Pagination page={page} pageSize={pageSize} totalItems={courses.length} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />}
        </div>
      </section>
    </>
  );
}
