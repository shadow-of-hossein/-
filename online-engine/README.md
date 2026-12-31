# Hossein Online Engine — Preview 0.1

یک موتور مشترک برای آنلاین‌کردن بازی‌ها و اپلیکیشن‌ها. این نسخه در شاخه مستقل GitHub ساخته شده و هنوز به سرویس Supabase وصل یا منتشر نشده است.

## امکانات نسخه 0.1

- پنل فارسی RTL برای ثبت‌نام و ورود مالک پلتفرم
- ساخت چند پروژه مستقل از یک حساب
- شناسه پروژه و کلید عمومی اختصاصی
- تولید کلید خصوصی یک‌بارنمایش؛ فقط هش آن در دیتابیس نگهداری می‌شود
- لغو پروژه و کلید عمومی
- SDK جاوااسکریپت برای ورود خودکار مهمان، ساخت/پیوستن به اتاق، حضور آنلاین، چت و ارسال رویدادهای بلادرنگ
- SDK سمت سرور برای ذخیره، خواندن و حذف داده‌های هر پروژه
- محدودیت اندازه رویداد و اعتبارسنجی نام رویداد
- تست‌های واحد با Node.js

## معماری

- Dashboard: پنل مدیریت مالک
- Supabase Auth: حساب مالک و نشست مهمان بازیکنان
- Postgres: ثبت پروژه‌ها، مالکیت و داده‌های دائمی
- Edge Functions: ایجاد/فهرست/لغو پروژه، اعتبارسنجی SDK و API خصوصی داده
- Supabase Realtime: حضور، چت و رویدادهای اتاق
- SDK: کدی که یک‌بار در بازی یا اپلیکیشن قرار می‌گیرد

کلید عمومی پروژه داخل برنامه قرار می‌گیرد. کلید خصوصی فقط برای API سمت سرور است و نباید در APK، JavaScript عمومی یا مخزن عمومی قرار گیرد. بازیکنان برای استفاده از برنامه نیازی به واردکردن کلید ندارند.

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
6. سه تابع `engine-admin`, `engine-client` و `engine-server` را deploy کن.
7. آدرس پروژه و Publishable Key را در فرم تنظیمات پنل وارد کن.

## نمونه استفاده در بازی

فایل `src/sdk/online-engine.js` را در پروژه بازی کپی کن (به‌تنهایی قابل استفاده است):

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

## نمونه استفاده در بک‌اند خود برنامه

```js
import { OnlineEngineServer } from "./server-client.mjs";

const store = new OnlineEngineServer({
  supabaseUrl: process.env.SUPABASE_URL,
  projectId: process.env.ENGINE_PROJECT_ID,
  secretKey: process.env.ENGINE_SECRET_KEY
});

await store.set("save-data", "player-42", { level: 5, score: 1200 });
const result = await store.get("save-data", "player-42");
```

این کد فقط روی سرور خصوصی برنامه اجرا می‌شود؛ هرگز `ENGINE_SECRET_KEY` را داخل بازی یا APK قرار نده.

## وضعیت و محدودیت‌های صادقانه

- سورس پنل، SDK، migration و Edge Functions در این شاخه قرار دارند؛ سرویس زنده هنوز provision/deploy نشده است.
- Realtime اتاق در این نسخه از Broadcast/Presence استفاده می‌کند. پیام‌ها و رویدادها زنده‌اند، اما تاریخچه چت هنوز ذخیره نمی‌شود.
- کانال‌ها با کد اتاق تصادفی و طولانی نام‌گذاری می‌شوند. برای بازی‌های حساس، باید سیاست عضویت سمت سرور و کانال‌های خصوصی با JWT محدودشده اضافه شود؛ کد اتاق را مانند کد دعوت در نظر بگیر.
- Anonymous Sign-ins باید در تنظیمات Supabase فعال باشد. این قابلیت برای ورود بدون فرم است، اما کاربر مهمان با پاک‌کردن داده‌های برنامه یا تعویض دستگاه حساب قبلی‌اش را از دست می‌دهد.
- این نسخه فعلاً SDK وب/JavaScript دارد؛ SDK اندروید/Kotlin در مرحله بعد اضافه می‌شود.
- کلید خصوصی در MVP فقط برای API داده سمت سرور استفاده می‌شود و هش آن در دیتابیس نگهداری می‌شود.
