import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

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

export default function SeoManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    const normalizedPath = pathname.length > 1 ? pathname.replace(/\/$/, '') : '/';
    const page = pages.find((item) => item.path === normalizedPath);
    const isPrivate = /^\/(admin|auth|account|teacher|employee|cart|contract-sign)(\/|$)/.test(normalizedPath);
    const isDetail = /^\/(blog|courses)\/[^/]+$/.test(normalizedPath);
    const title = page?.title || (normalizedPath.startsWith('/blog/') ? 'مطالعه مقاله | وبلاگ مبینافناوران' : normalizedPath.startsWith('/courses/') ? 'جزئیات دوره آموزشی | مبینافناوران' : DEFAULT_TITLE);
    const description = page?.description || (normalizedPath.startsWith('/blog/') ? 'مطالب تخصصی و آموزشی مبینافناوران درباره فناوری و توسعه نرم‌افزار.' : normalizedPath.startsWith('/courses/') ? 'جزئیات دوره، سرفصل‌ها و آموزش‌های کاربردی برنامه‌نویسی در آکادمی مبینافناوران.' : DEFAULT_DESCRIPTION);
    const canonical = `${SITE_URL}${normalizedPath}`;

    document.title = title;
    setMeta('name', 'description', description);
    setMeta('name', 'robots', isPrivate ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
    setMeta('property', 'og:locale', 'fa_IR');
    setMeta('property', 'og:type', isDetail ? 'article' : 'website');
    setMeta('property', 'og:site_name', 'مبینافناوران');
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('name', 'twitter:card', 'summary');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);

    let canonicalLink = document.head.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonical;
  }, [pathname]);

  return null;
}
