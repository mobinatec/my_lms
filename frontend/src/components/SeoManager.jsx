import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getBlogPost, getCourseDetail } from '../api/client.js';

const SITE_URL = 'https://mobinatec.ir';
const DEFAULT_TITLE = 'مبینافناوران | طراحی سایت، توسعه نرم‌افزار و آموزش برنامه‌نویسی';
const DEFAULT_DESCRIPTION = 'مبینافناوران؛ طراحی و توسعه وب‌سایت و نرم‌افزارهای اختصاصی، اپلیکیشن، مشاوره فناوری و آموزش کاربردی برنامه‌نویسی.';

const pages = [
  { path: '/', title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION },
  { path: '/about', title: 'درباره مبینافناوران | تیم توسعه نرم‌افزار', description: 'با تیم مبینافناوران، تجربه و رویکرد ما در طراحی، توسعه و پشتیبانی محصولات نرم‌افزاری آشنا شوید.' },
  { path: '/services', title: 'خدمات طراحی سایت و توسعه نرم‌افزار | مبینافناوران', description: 'خدمات طراحی وب‌سایت، توسعه نرم‌افزار اختصاصی، اپلیکیشن موبایل، مشاوره فنی و راهکارهای دیجیتال مبینافناوران.' },
  { path: '/portfolio', title: 'نمونه‌کارهای طراحی سایت و نرم‌افزار | مبینافناوران', description: 'نمونه پروژه‌های طراحی وب‌سایت، سامانه‌های اختصاصی و محصولات نرم‌افزاری اجراشده توسط تیم مبینافناوران.' },
  { path: '/courses', title: 'دوره‌های آموزش برنامه‌نویسی | آکادمی مبینافناوران', description: 'دوره‌های کاربردی برنامه‌نویسی و توسعه وب، از مقدماتی تا پیشرفته، همراه با تمرین و پروژه عملی.' },
  { path: '/blog', title: 'وبلاگ فناوری و برنامه‌نویسی | مبینافناوران', description: 'مقالات و آموزش‌های تخصصی درباره برنامه‌نویسی، طراحی وب، توسعه نرم‌افزار و فناوری‌های روز.' },
  { path: '/contact', title: 'تماس با مبینافناوران | درخواست مشاوره و همکاری', description: 'برای سفارش طراحی سایت، توسعه نرم‌افزار یا دریافت مشاوره فناوری با تیم مبینافناوران در ارتباط باشید.' },
  { path: '/subscriptions', title: 'طرح‌های عضویت و اشتراک | مبینافناوران', description: 'آشنایی با طرح‌های عضویت و دسترسی به خدمات و محتوای آموزشی مبینافناوران.' },
];

function setMeta(attribute, key, content) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function setCanonical(path) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = `${SITE_URL}${path}`;
}

function setStructuredData(data) {
  const id = 'page-structured-data';
  let script = document.getElementById(id);
  if (!data) {
    script?.remove();
    return;
  }
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

function applyMetadata({ title, description, path, type = 'website', schema = null, privatePage = false }) {
  document.title = title;
  setMeta('name', 'description', description);
  setMeta('name', 'robots', privatePage ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  setMeta('property', 'og:locale', 'fa_IR');
  setMeta('property', 'og:type', type);
  setMeta('property', 'og:site_name', 'مبینافناوران');
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', description);
  setMeta('property', 'og:url', `${SITE_URL}${path}`);
  setMeta('name', 'twitter:card', 'summary');
  setMeta('name', 'twitter:title', title);
  setMeta('name', 'twitter:description', description);
  setCanonical(path);
  setStructuredData(schema);
}

export default function SeoManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    let cancelled = false;
    const normalizedPath = pathname.length > 1 ? pathname.replace(/\/$/, '') : '/';
    const page = pages.find((item) => item.path === normalizedPath);
    const isPrivate = /^\/(admin|auth|account|teacher|employee|cart|contract-sign)(\/|$)/.test(normalizedPath);
    const blogMatch = normalizedPath.match(/^\/blog\/([^/]+)$/);
    const courseMatch = normalizedPath.match(/^\/courses\/([^/]+)$/);
    const isDetail = Boolean(blogMatch || courseMatch);
    const title = page?.title || (blogMatch ? 'مطالعه مقاله | وبلاگ مبینافناوران' : courseMatch ? 'جزئیات دوره آموزشی | مبینافناوران' : DEFAULT_TITLE);
    const description = page?.description || (blogMatch ? 'مطالب تخصصی و آموزشی مبینافناوران درباره فناوری و توسعه نرم‌افزار.' : courseMatch ? 'جزئیات دوره، سرفصل‌ها و آموزش‌های کاربردی برنامه‌نویسی در آکادمی مبینافناوران.' : DEFAULT_DESCRIPTION);

    applyMetadata({
      title,
      description,
      path: normalizedPath,
      type: blogMatch ? 'article' : 'website',
      privatePage: isPrivate,
    });

    if (blogMatch) {
      getBlogPost(decodeURIComponent(blogMatch[1])).then((post) => {
        if (cancelled || !post) return;
        const postTitle = `${post.title} | وبلاگ مبینافناوران`;
        const postDescription = String(post.excerpt || post.content || description).replace(/\s+/g, ' ').trim().slice(0, 300);
        applyMetadata({
          title: postTitle,
          description: postDescription,
          path: normalizedPath,
          type: 'article',
          schema: {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: post.title,
            description: postDescription,
            inLanguage: 'fa-IR',
            mainEntityOfPage: `${SITE_URL}${normalizedPath}`,
            author: { '@type': 'Organization', name: 'مبینافناوران', url: SITE_URL },
            publisher: { '@type': 'Organization', name: 'مبینافناوران', url: SITE_URL },
            keywords: Array.isArray(post.tags) ? post.tags.join(', ') : undefined,
          },
        });
      }).catch(() => {});
    }

    if (courseMatch) {
      getCourseDetail(decodeURIComponent(courseMatch[1])).then((course) => {
        if (cancelled || !course) return;
        const courseTitle = `${course.title} | آکادمی مبینافناوران`;
        const courseDescription = String(course.summary || course.description || description).replace(/\s+/g, ' ').trim().slice(0, 300);
        const topics = Array.isArray(course.topics) ? course.topics : [];
        applyMetadata({
          title: courseTitle,
          description: courseDescription,
          path: normalizedPath,
          type: 'website',
          schema: {
            '@context': 'https://schema.org',
            '@type': 'Course',
            name: course.title,
            description: courseDescription,
            inLanguage: 'fa-IR',
            educationalLevel: course.level || undefined,
            teaches: topics.length ? topics : undefined,
            provider: { '@type': 'Organization', name: 'مبینافناوران', url: SITE_URL },
            url: `${SITE_URL}${normalizedPath}`,
            isAccessibleForFree: course.courseType === 'free' || Boolean((course.plans || []).some((plan) => plan.free === true && plan.guestAllowed !== false)),
          },
        });
      }).catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return null;
}
