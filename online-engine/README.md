# Hossein Online Engine — Preview 0.1

یک موتور مشترک برای آنلاین‌کردن بازی‌ها و اپلیکیشن‌ها. این نسخه در شاخه مستقل GitHub ساخته شده و هنوز به سرویس Supabase وصل یا منتشر نشده است.

## امکانات نسخه 0.1

- پنل فارسی RTL برای ثبت‌نام و ورود مالک پلتفرم
- ساخت چند پروژه مستقل از یک حساب
- شناسه پروژه و کلید عمومی اختصاصی
- تولید کلید خصوصی یک‌بارنمایش؛ فقط هش آن در دیتابیس نگهداری می‌شود
- لغو پروژه و کلید عمومی
- SDK جاوااسکریپت برای ورود خودکار مهمان، ساخت/پیوستن به اتاق، حضور آنلاین، چت و ارسال رویدادهای بلادرنگ
- محدودیت اندازه رویداد و اعتبارسنجی نام رویداد
- تست‌های واحد با Node.js

## معماری

- Dashboard: پنل مدیریت مالک
- Supabase Auth: حساب مالک و نشست مهمان بازیکنان
- Postgres: ثبت پروژه‌ها و مالکیت آن‌ها
- Edge Functions: ایجاد/فهرست/لغو پروژه و اعتبارسنجی اتصال SDK
- Supabase Realtime: حضور، چت و رویدادهای اتاق
- SDK: کدی که یک‌بار در بازی یا اپلیکیشن قرار می‌گیرد

کلید عمومی پروژه داخل برنامه قرار می‌گیرد. کلید خصوصی فقط برای عملیات مورداعتماد سمت سرور است و نباید در APK، JavaScript عمومی یا مخزن عمومی قرار گیرد. بازیکنان برای استفاده از برنامه نیازی به واردکردن کلید ندارند.

## راه‌اندازی محلی

نیازمند Node.js 20 یا جدیدتر:

```bash
npm test
npm run serve
```

سپس صفحه را در `http://localhost:4173` باز کن.

## راه‌اندازی بک‌اند

1. یک پروژه Supabase برای Online Engine انتخاب یا ایجاد کن.
2. migration موجود در `supabase/migrations` را روی همان پروژه اجرا کن.
3. در Auth تنظیمات، Anonymous Sign-ins را فعال کن تا کاربران بازی بدون ایمیل و رمز عبور، نشست مهمان خودکار بگیرند.
4. برای مقابله با ساخت انبوه حساب مهمان، محدودیت نرخ و CAPTCHA/Turnstile را قبل از انتشار عمومی تنظیم کن.
5. متغیرهای محیطی Edge Functions را بررسی کن: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (یا `SUPABASE_ANON_KEY`) و `SUPABASE_SECRET_KEY` (یا کلید سازگار قدیمی).
6. دو تابع `engine-admin` و `engine-client` را deploy کن.
7. آدرس پروژه و Publishable Key را در فرم تنظیمات پنل وارد کن.

## نمونه استفاده در بازی

```js
import { OnlineEngine } from "./online-engine.js";

const online = new OnlineEngine({
  supabaseUrl: "https://YOUR_PROJECT.supabase.co",
  publishableKey: "sb_publishable_...",
  projectId: "PROJECT_UUID",
  publicKey: "he_pub_...",
  displayName: "بازیکن"
});

await online.connect();
const roomCode = await online.createRoom();

online.onPresence((players) => console.log(players));
online.onChat((message) => console.log(message.text));
online.onEvent((event) => console.log(event.event, event.data));

await online.sendChat("سلام!");
await online.send("player-moved", { x: 10, y: 20 });
```

برای پیوستن بازیکن دوم: `await online.joinRoom(roomCode)`. کد اتاق را داخل رابط خود بازی نمایش بده؛ این کد دعوت اتاق است، نه کلید اتصال SDK.

## وضعیت و محدودیت‌های صادقانه

- سورس پنل، SDK، migration و Edge Functions در این شاخه قرار دارند؛ سرویس زنده هنوز provision/deploy نشده است.
- Realtime اتاق در این نسخه از Broadcast/Presence استفاده می‌کند. پیام‌ها و رویدادها زنده‌اند، اما تاریخچه چت و ذخیره دائمی وضعیت بازی هنوز در این MVP پیاده‌سازی نشده است.
- کانال‌ها با کد اتاق تصادفی و طولانی نام‌گذاری می‌شوند. برای بازی‌های حساس، باید سیاست عضویت سمت سرور و کانال‌های خصوصی با JWT محدودشده اضافه شود؛ کد اتاق را مانند کد دعوت در نظر بگیر.
- Anonymous Sign-ins باید در تنظیمات Supabase فعال باشد. این قابلیت برای ورود بدون فرم است، اما کاربر مهمان با پاک‌کردن داده‌های برنامه یا تعویض دستگاه حساب قبلی‌اش را از دست می‌دهد.
- این نسخه فعلاً SDK وب/JavaScript دارد؛ SDK اندروید/Kotlin در مرحله بعد اضافه می‌شود.
- کلید خصوصی در MVP برای قابلیت‌های مدیریتی آینده صادر و هش می‌شود؛ اتصال عمومی بازی فقط به کلید عمومی نیاز دارد.
