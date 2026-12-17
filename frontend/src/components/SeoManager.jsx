import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getBlogPost, getCourseDetail, getPublicCmsPage, getPortfolio } from '../api/client.js';
import { getServiceLandingPage } from '../pages/serviceLandingData.js';

const SITE_URL = 'https://mobinatec.ir';
const BRAND = 'مبینا فناوران';
const DEFAULT_TITLE = 'مبینافناوران | طراحی سایت، توسعه نرم‌افزار و آموزش برنامه‌نویسی';
const DEFAULT_DESCRIPTION = 'مبینا فناوران ارائه‌دهنده خدمات طراحی وب‌سایت، توسعه نرم‌افزار اختصاصی، اپلیکیشن، مشاوره فناوری و آموزش برنامه‌نویسی.';

const portfolioSlug = (item) => {
  const title = String(item?.title || '').trim().toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return `${item?.id}-${title}`;
};

const pages = [
  { path: '/', title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION },
  { path: '/services', title: 'خدمات طراحی سایت و توسعه نرم‌افزار | مبینا فناوران', description: 'آشنایی با خدمات مبینا فناوران در زمینه طراحی وب‌سایت، توسعه سامانه‌های اختصاصی، اپلیکیشن و راهکارهای نرم‌افزاری.' },
  { path: '/portfolio', title: 'نمونه‌کارهای طراحی سایت و نرم‌افزار | مبینا فناوران', description: 'نمونه پروژه‌های طراحی وب‌سایت، توسعه نرم‌افزار و سامانه‌های اختصاصی مبینا فناوران را مشاهده کنید.' },
  { path: '/about', title: 'درباره مبینا فناوران | معرفی شرکت', description: 'با مبینا فناوران، حوزه فعالیت، رویکرد فنی و خدمات تخصصی این مجموعه در فناوری و توسعه نرم‌افزار آشنا شوید.' },
  { path: '/courses', title: 'آموزش برنامه‌نویسی | مبینا فناوران', description: 'دوره‌های آموزش برنامه‌نویسی، آموزش پایتون و توسعه وب با تمرین و پروژه عملی در مبینا فناوران.' },
  { path: '/blog', title: 'مقالات برنامه‌نویسی و فناوری | مبینا فناوران', description: 'مقالات و آموزش‌های مبینا فناوران درباره برنامه‌نویسی، توسعه وب، نرم‌افزار و فناوری اطلاعات.' },
  { path: '/contact', title: 'تماس با شرکت مبینا فناوران | درخواست مشاوره', description: 'برای دریافت مشاوره، بررسی نیازهای پروژه و همکاری در زمینه طراحی سایت و توسعه نرم‌افزار با مبینا فناوران تماس بگیرید.' },
  { path: '/subscriptions', title: 'طرح‌های عضویت و اشتراک | مبینا فناوران', description: 'آشنایی با طرح‌های عضویت و دسترسی به خدمات و محتوای آموزشی مبینا فناوران.' },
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

function applyMetadata({ title, description, path, type = 'website', schema = null, privatePage = false, image = '' , robots = '' }) {
  document.title = title;
  setMeta('name', 'description', description);
  setMeta('name', 'robots', privatePage ? 'noindex, nofollow' : (robots || 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'));
  setMeta('property', 'og:locale', 'fa_IR');
  setMeta('property', 'og:type', type);
  setMeta('property', 'og:site_name', BRAND);
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', description);
  setMeta('property', 'og:url', `${SITE_URL}${path}`);
  setMeta('property', 'og:image', image || '');
  setMeta('name', 'twitter:image', image || '');
  setMeta('name', 'twitter:card', image ? 'summary_large_image' : 'summary');
  setMeta('name', 'twitter:title', title);
  setMeta('name', 'twitter:description', description);
  setCanonical(path);
  setStructuredData(schema);
}

function cleanDescription(value, fallback) {
  const plain = String(value || fallback).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return plain.slice(0, 300);
}

export default function SeoManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    let cancelled = false;
    const normalizedPath = pathname.length > 1 ? pathname.replace(/\/$/, '') : '/';
    const page = pages.find((item) => item.path === normalizedPath);
    const isPrivate = /^\/(admin|auth|account|teacher|employee|cart|contract-sign)(\/|$)/.test(normalizedPath);
    const landingMatch = normalizedPath.match(/^\/services\/([^/]+)$/);
    const landingPage = landingMatch ? getServiceLandingPage(decodeURIComponent(landingMatch[1])) : null;
    const blogMatch = normalizedPath.match(/^\/blog\/([^/]+)$/);
    const courseMatch = normalizedPath.match(/^\/courses\/([^/]+)$/);
    const portfolioMatch = normalizedPath.match(/^\/portfolio\/([^/]+)$/);
    const isNotFound = !page && !landingPage && !blogMatch && !courseMatch && !portfolioMatch && !isPrivate;
    const title = page?.title || landingPage?.seoTitle || (blogMatch ? `مقاله | وبلاگ ${BRAND}` : courseMatch ? `دوره آموزشی | ${BRAND}` : portfolioMatch ? `جزئیات نمونه‌کار | ${BRAND}` : isNotFound ? `صفحه پیدا نشد | ${BRAND}` : DEFAULT_TITLE);
    const description = page?.description || landingPage?.seoDescription || (blogMatch ? `مطالب تخصصی ${BRAND} درباره فناوری و توسعه نرم‌افزار.` : courseMatch ? `جزئیات دوره، سرفصل‌ها و آموزش برنامه‌نویسی در ${BRAND}.` : portfolioMatch ? `معرفی جزئیات پروژه، امکانات و فناوری‌های استفاده‌شده در نمونه‌کارهای ${BRAND}.` : DEFAULT_DESCRIPTION);

    const landingSchema = landingPage ? {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Service',
          name: landingPage.eyebrow,
          description: landingPage.seoDescription,
          serviceType: landingPage.eyebrow,
          provider: { '@type': 'Organization', name: BRAND, url: SITE_URL },
          areaServed: { '@type': 'Country', name: 'Iran' },
          url: `${SITE_URL}${normalizedPath}`,
        },
        {
          '@type': 'FAQPage',
          mainEntity: landingPage.faqs.map(([question, answer]) => ({
            '@type': 'Question',
            name: question,
            acceptedAnswer: { '@type': 'Answer', text: answer },
          })),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'خانه', item: SITE_URL },
            { '@type': 'ListItem', position: 2, name: 'خدمات', item: SITE_URL + '/services' },
            { '@type': 'ListItem', position: 3, name: landingPage.title, item: SITE_URL + normalizedPath },
          ],
        },
      ],
    } : null;
    applyMetadata({ title, description, path: normalizedPath, type: blogMatch ? 'article' : 'website', schema: landingSchema, privatePage: isPrivate || isNotFound });

    if (landingMatch) {
      getPublicCmsPage(decodeURIComponent(landingMatch[1])).then((cmsPage) => {
        if (cancelled || !cmsPage) return;
        if (cmsPage.published === false || cmsPage.status === 'draft') {
          applyMetadata({ title: `صفحه در دسترس نیست | ${BRAND}`, description: 'این صفحه در حال حاضر منتشر نشده است.', path: normalizedPath, privatePage: true });
          return;
        }
        const cmsTitle = cmsPage.seoTitle || cmsPage.title || title;
        const cmsDescription = cleanDescription(cmsPage.seoDescription || cmsPage.description, description);
        const questions = Array.isArray(cmsPage.faqs) ? cmsPage.faqs : [];
        applyMetadata({
          title: cmsTitle,
          description: cmsDescription,
          path: cmsPage.canonicalPath || normalizedPath,
          image: cmsPage.ogImage || '',
          robots: cmsPage.robots || '',
          schema: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Service',
                name: cmsPage.eyebrow || cmsPage.title,
                description: cmsDescription,
                serviceType: cmsPage.eyebrow || cmsPage.title,
                keywords: cmsPage.focusKeyword || undefined,
                provider: { '@type': 'Organization', name: BRAND, url: SITE_URL },
                areaServed: { '@type': 'Country', name: 'Iran' },
                url: `${SITE_URL}${normalizedPath}`,
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'خانه', item: SITE_URL },
                  { '@type': 'ListItem', position: 2, name: 'خدمات', item: SITE_URL + '/services' },
                  { '@type': 'ListItem', position: 3, name: cmsPage.title || cmsPage.eyebrow, item: SITE_URL + normalizedPath },
                ],
              },
              ...(questions.length ? [{
                '@type': 'FAQPage',
                mainEntity: questions.map(([question, answer]) => ({
                  '@type': 'Question',
                  name: question,
                  acceptedAnswer: { '@type': 'Answer', text: answer },
                })),
              }] : []),
            ],
          },
        });
      }).catch(() => {});
    }

    if (blogMatch) {
      getBlogPost(decodeURIComponent(blogMatch[1])).then((post) => {
        if (cancelled) return;
        if (!post) {
          applyMetadata({ title: `مقاله پیدا نشد | ${BRAND}`, description: 'مقاله موردنظر در دسترس نیست.', path: normalizedPath, privatePage: true });
          return;
        }
        const postTitle = `${post.title} | مقالات ${BRAND}`;
        const postDescription = cleanDescription(post.excerpt || post.content, description);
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
            author: { '@type': 'Organization', name: BRAND, url: SITE_URL },
            publisher: { '@type': 'Organization', name: BRAND, url: SITE_URL },
            keywords: Array.isArray(post.tags) ? post.tags.join(', ') : undefined,
          },
        });
      }).catch(() => {});
    }

    if (portfolioMatch) {
      getPortfolio().then((items) => {
        if (cancelled) return;
        const project = (Array.isArray(items) ? items : []).find((item) => portfolioSlug(item) === decodeURIComponent(portfolioMatch[1]));
        if (!project) {
          applyMetadata({ title: `نمونه‌کار پیدا نشد | ${BRAND}`, description: 'نمونه‌کار موردنظر در دسترس نیست.', path: normalizedPath, privatePage: true });
          return;
        }
        const projectTitle = cleanDescription(project.seoTitle, `${project.title} | نمونه‌کارهای ${BRAND}`).slice(0, 70);
        const projectDescription = cleanDescription(project.seoDescription || project.longDescription || project.summary || project.demoDescription, `جزئیات ${project.title}؛ معرفی قابلیت‌ها و فناوری‌های پروژه.`);
        const firstImage = Array.isArray(project.images) && project.images.length ? project.images[0] : '';
        const image = project.ogImage || (typeof firstImage === 'string' ? firstImage : firstImage?.src || '');
        const imageUrl = image.startsWith('http') ? image : image ? `${SITE_URL}${image.startsWith('/') ? '' : '/'}${image}` : '';
        applyMetadata({
          title: projectTitle,
          description: projectDescription,
          path: normalizedPath,
          image: imageUrl,
          schema: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'CreativeWork',
                name: project.title,
                description: projectDescription,
                inLanguage: 'fa-IR',
                author: { '@type': 'Organization', name: BRAND, url: SITE_URL },
                url: `${SITE_URL}${normalizedPath}`,
                image: imageUrl || undefined,
                keywords: [project.focusKeyword, project.category, ...(Array.isArray(project.stack) ? project.stack : [])].filter(Boolean).join(', '),
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'خانه', item: SITE_URL },
                  { '@type': 'ListItem', position: 2, name: 'نمونه‌کارها', item: SITE_URL + '/portfolio' },
                  { '@type': 'ListItem', position: 3, name: project.title, item: SITE_URL + normalizedPath },
                ],
              },
            ],
          },
        });
      }).catch(() => {});
    }

    if (courseMatch) {
      getCourseDetail(decodeURIComponent(courseMatch[1])).then((course) => {
        if (cancelled) return;
        if (!course) {
          applyMetadata({ title: `دوره پیدا نشد | ${BRAND}`, description: 'دوره موردنظر در دسترس نیست.', path: normalizedPath, privatePage: true });
          return;
        }
        const courseTitle = `${course.title} | آموزش برنامه‌نویسی ${BRAND}`;
        const courseDescription = cleanDescription(course.summary || course.description, description);
        const topics = Array.isArray(course.topics) ? course.topics : [];
        applyMetadata({
          title: courseTitle,
          description: courseDescription,
          path: normalizedPath,
          schema: {
            '@context': 'https://schema.org',
            '@type': 'Course',
            name: course.title,
            description: courseDescription,
            inLanguage: 'fa-IR',
            educationalLevel: course.level || undefined,
            teaches: topics.length ? topics : undefined,
            provider: { '@type': 'Organization', name: BRAND, url: SITE_URL },
            url: `${SITE_URL}${normalizedPath}`,
            isAccessibleForFree: course.courseType === 'free' || Boolean((course.plans || []).some((plan) => plan.free === true && plan.guestAllowed !== false)),
          },
        });
      }).catch(() => {});
    }

    return () => { cancelled = true; };
  }, [pathname]);

  return null;
}
