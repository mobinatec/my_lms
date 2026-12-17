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

    let cancelled = false;
    let frame = 0;
    let observer;

    const alignLearningPath = () => {
      if (cancelled) return;
      const target = document.getElementById('learning-path');
      const header = document.querySelector('.site-header');
      if (!target || !header) return;

      // The settings and web fonts can change the height of content above the
      // target after the route first renders. Measure the final layout each time.
      const headerBottom = header.getBoundingClientRect().bottom;
      const targetTop = target.getBoundingClientRect().top;
      const destination = window.scrollY + targetTop - headerBottom;
      window.scrollTo({ top: Math.max(0, destination), left: 0, behavior: 'auto' });
    };

    const scheduleAlignment = () => {
      if (cancelled) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => requestAnimationFrame(alignLearningPath));
    };

    scheduleAlignment();

    const header = document.querySelector('.site-header');
    if (header && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(scheduleAlignment);
      observer.observe(header);
    }

    if (document.fonts?.ready) {
      document.fonts.ready.then(scheduleAlignment).catch(() => {});
    }

    // Re-align after asynchronously loaded page settings have been rendered.
    const settleTimer = window.setTimeout(scheduleAlignment, 250);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
      observer?.disconnect();
    };
  }, [location.pathname, location.hash, settings]);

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
          <div className="course-intro card">
            <div><span className="eyebrow">{settings?.content?.courses?.introEyebrow || 'آموزش برنامه‌نویسی در مبینا فناوران'}</span><h2 id="learning-path" style={{ scrollMarginTop: 0 }}>{settings?.content?.courses?.introTitle || 'مسیر یادگیری واقعی، از شروع تا ساخت پروژه'}</h2><p>{settings?.content?.courses?.introDescription || 'دوره‌ها با درس‌های مرحله‌ای، تمرین، پروژه و امکان ارتباط با مدرس طراحی شده‌اند. برای شروع، یک دوره رایگان برای مهمان‌ها در دسترس است و برای مسیرهای پیشرفته می‌توانید پلن مناسب خود را انتخاب کنید.'}</p></div>
            <div className="course-intro-points"><span>✓ {settings?.content?.courses?.point1 || 'دوره رایگان برای مهمان'}</span><span>✓ {settings?.content?.courses?.point2 || 'مسیرهای مقدماتی تا پیشرفته'}</span><span>✓ {settings?.content?.courses?.point3 || 'تمرین و پروژه عملی'}</span></div>
          </div>
        </div>
      </section>

      <section className="section course-list-section">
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
