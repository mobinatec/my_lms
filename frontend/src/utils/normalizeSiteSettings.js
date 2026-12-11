const BRAND = 'مبینا فناوران';

function replaceBrand(value) {
  if (typeof value !== 'string') return value;
  const cleaned = value.replace(/کدسازان|مبینافناوران/g, BRAND);
  if (['hello@codesazan.dev', 'info@codesazan.local', '09120000000', '021-88990011 | 0912-0000000', 'تهران، خیابان کارگر شمالی، برج فناوری، طبقه ۶', 'شنبه تا چهارشنبه، ۹:۰۰ تا ۱۸:۰۰'].includes(cleaned)) return '';
  return cleaned;
}

function normalizeTree(value) {
  if (Array.isArray(value)) return value.map(normalizeTree);
  if (!value || typeof value !== 'object') return replaceBrand(value);
  return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, normalizeTree(child)]));
}

export function normalizeSiteSettings(settings) {
  const normalized = normalizeTree(settings || {});
  normalized.siteName = BRAND;
  normalized.content = normalized.content || {};
  const content = normalized.content;
  const seoCopy = {
    global: { portfolio: 'نمونه‌کارها', courses: 'آموزش برنامه‌نویسی', about: 'درباره ما' },
    footer: { copyright: '© مبینا فناوران — تمامی حقوق محفوظ است' },
    home: {
      quoteText: '«از تحلیل نیاز تا طراحی و توسعه نرم‌افزار اختصاصی، در تمام مراحل پروژه همراه شما هستیم.»',
      quoteAttribution: '— مبینا فناوران',
      eyebrow: 'طراحی سایت · توسعه نرم‌افزار اختصاصی · آموزش برنامه‌نویسی',
      title: 'شرکت طراحی و توسعه نرم‌افزار',
      titleAccent: 'اختصاصی',
      description: 'مبینا فناوران با تمرکز بر طراحی وب‌سایت و توسعه نرم‌افزارهای اختصاصی، ایده‌های کسب‌وکار شما را به راهکارهای دیجیتال کاربردی و قابل توسعه تبدیل می‌کند. آموزش برنامه‌نویسی نیز در کنار خدمات اصلی ارائه می‌شود.',
      primary: 'درخواست مشاوره پروژه',
      servicesTitle: 'خدمات طراحی سایت و توسعه نرم‌افزار اختصاصی',
      servicesDescription: 'از طراحی وب‌سایت حرفه‌ای تا پیاده‌سازی سامانه‌های اختصاصی؛ همراه شما در تحلیل، توسعه و پشتیبانی محصول. آموزش برنامه‌نویسی، خدمت مکمل مبینا فناوران است.'
    },
    services: {
      title: 'خدمات طراحی سایت و برنامه‌نویسی',
      description: 'مبینا فناوران خدمات طراحی وب‌سایت، توسعه نرم‌افزار اختصاصی و وب‌اپلیکیشن را متناسب با نیاز کسب‌وکارها ارائه می‌کند. آموزش برنامه‌نویسی نیز به‌عنوان خدمت مکمل در دسترس است.'
    },
    portfolio: {
      title: 'نمونه‌کارهای طراحی سایت و نرم‌افزار',
      description: 'نمونه پروژه‌های طراحی وب‌سایت، توسعه نرم‌افزار و سامانه‌های اختصاصی مبینا فناوران را بررسی کنید.'
    },
    about: {
      title: 'شرکت مبینا فناوران',
      description: 'مبینا فناوران در زمینه طراحی وب‌سایت و توسعه نرم‌افزارهای اختصاصی فعالیت می‌کند و از تحلیل نیاز تا طراحی، پیاده‌سازی و پشتیبانی در کنار کسب‌وکارهاست.',
      storyDescription: 'مبینا فناوران با تمرکز بر طراحی وب و توسعه نرم‌افزارهای اختصاصی، راهکارهای دیجیتال متناسب با نیاز سازمان‌ها و کسب‌وکارها ارائه می‌کند. آموزش برنامه‌نویسی نیز در کنار فعالیت اصلی مجموعه قرار دارد.'
    },
    courses: {
      title: 'آموزش برنامه‌نویسی',
      description: 'دوره‌های آموزش برنامه‌نویسی مبینا فناوران با تمرین و پروژه عملی طراحی شده‌اند؛ این آموزش‌ها در کنار خدمات اصلی طراحی سایت و توسعه نرم‌افزار اختصاصی ارائه می‌شوند.',
      introEyebrow: 'آموزش برنامه‌نویسی در مبینا فناوران'
    },
    blog: {
      title: 'مقالات برنامه‌نویسی و فناوری',
      description: 'مقالات مبینا فناوران درباره طراحی وب‌سایت، توسعه نرم‌افزار، برنامه‌نویسی و فناوری اطلاعات؛ برای آشنایی با راهکارها و دانش فنی روز.'
    },
    contact: {
      title: 'تماس با شرکت مبینا فناوران',
      description: 'برای دریافت مشاوره، بررسی نیاز پروژه و همکاری در زمینه طراحی سایت و توسعه نرم‌افزار اختصاصی با مبینا فناوران در ارتباط باشید.'
    }
  };
  for (const [section, values] of Object.entries(seoCopy)) {
    content[section] = { ...(content[section] || {}), ...values };
  }
  return normalized;
}

export default normalizeSiteSettings;
