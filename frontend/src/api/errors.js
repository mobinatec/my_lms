export function apiErrorMessage(error, fallback = 'عملیات انجام نشد') {
  const response = error?.response?.data;
  if (typeof response === 'string' && response.trim()) return response.trim();
  const message = response?.message || response?.error?.message || error?.message;
  if (message) return String(message);
  if (error?.code === 'ECONNABORTED') return 'زمان انتظار پاسخ سرور تمام شد. دوباره تلاش کنید.';
  if (error?.response?.status === 401) return 'نشست شما معتبر نیست؛ دوباره وارد پنل شوید.';
  if (error?.response?.status === 403) return 'دسترسی انجام این عملیات برای شما مجاز نیست.';
  if (error?.response?.status === 404) return 'مورد درخواستی پیدا نشد.';
  if (error?.response?.status === 413) return 'حجم فایل یا اطلاعات ارسالی بیش از حد مجاز است.';
  if (error?.response?.status === 429) return 'تعداد درخواست‌ها زیاد شده است؛ چند لحظه بعد دوباره تلاش کنید.';
  if (error?.response?.status >= 500) return 'خطای داخلی سرور رخ داد. جزئیات در گزارش خطای سرور ثبت شده است.';
  return fallback;
}
