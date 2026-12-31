# Hot Edit — مرکز پروژه‌های حسین

داشبورد استاتیک برای مرور پروژه‌های مخزن مرکزی GitHub و اجرای پیش‌نمایش فایل‌های HTML.

## امکانات
- دریافت پوشه‌های پروژه از ریشه مخزن عمومی shadow-of-hossein/- در شاخه main.
- کارت مستقل برای هر پوشه؛ حذف پوشه‌های سیستمی و خود project-hub از فهرست.
- جست‌وجوی پروژه‌ها و بروزرسانی دستی.
- پنجره جزئیات با فهرست بازگشتی فایل‌ها، جست‌وجو و نمایش متنی فایل انتخابی.\n- دکمه دانلود برای هر پروژه: پروژه تک‌فایلی با پسوند اصلی دانلود می‌شود و پروژه چندفایلی به ZIP کامل تبدیل می‌شود.
- شناسایی نقطه شروع HTML در ریشه یا زیرپوشه‌های حداکثر سه‌سطحی؛ اولویت index.html، game.html، app.html و play.html.
- پیش‌نمایش ایزوله در iframe با sandbox و مسیر پایه برای فایل‌های نسبی.
- پیام روشن برای پروژه‌هایی که به build یا سرور نیاز دارند.
- رابط فارسی RTL و واکنش‌گرا.

## فایل‌ها
- index.html: رابط و پنجره‌ها
- styles.css: طراحی واکنش‌گرا
- app.js: GitHub API، فهرست پروژه‌ها، فایل‌ها و پیش‌نمایش

## اجرا
پروژه استاتیک است؛ index.html را روی هاست استاتیک مانند Floot قرار بده. سرور اختصاصی یا کلید API لازم ندارد؛ مخزن باید عمومی باشد.

## محدودیت‌ها
- GitHub Contents و Git Trees API محدودیت نرخ درخواست دارند.
- داشبورد HTML/CSS/JS مرورگر را پیش‌نمایش می‌کند؛ پروژه‌های Node، React، Vite، Python، دیتابیس یا backend را build/اجرا نمی‌کند.
- مسیر فایل‌های نسبی به پوشه فایل شروع نگاشت می‌شود؛ پروژه‌های نیازمند build باید نسخه استاتیک buildشده داشته باشند.
- iframe ایزوله است؛ ورود، کوکی دامنه اصلی و APIهای دارای CORS ممکن است در پیش‌نمایش کار نکنند.
- این روش خواندن مخزن عمومی از GitHub API است، نه همگام‌سازی native Git provider در Floot.
- داشبورد فقط می‌خواند و پروژه‌ها را تغییر نمی‌دهد.

مخزن: https://github.com/shadow-of-hossein/-

## Execution fallbacks

The project preview dialog provides several ways to run or inspect a project:
- **Internal Preview** runs a detected HTML entry file inside a sandboxed iframe.
- **Static Preview** is offered when an HTML entry exists and opens that file through raw.githack.
- **StackBlitz** imports the selected project folder directly from this public GitHub repository.
- **Replit** imports the repository root; for this monorepo, select the intended project folder after import.
- **GitHub source** remains available as a final inspection fallback.

Runtime errors from the internal preview are surfaced in the dialog, where the alternate environments remain available. StackBlitz and Replit are external services and may not support every backend, dependency, or framework.
