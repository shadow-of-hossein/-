# Hossein Central API v2

سرویس مرکزی HTTP برای چند اپلیکیشن مستقل. برای هر پروژه یک App مستقل و یک API Key مجزا صادر می‌شود؛ داده‌های هر App به‌صورت خودکار از سایر Appها جدا هستند.

## قابلیت‌ها
- ساخت App و صدور کلید اختصاصی با پیشوند `hc_live_` از پنل مدیریتی API.
- نمایش کلید فقط یک‌بار هنگام ساخت؛ فقط هش SHA-256 کلید در دیتابیس نگهداری می‌شود.
- ابطال کلید از طریق حذف دسترسی App؛ پس از ابطال، درخواست‌های قبلی رد می‌شوند.
- ورود مدیر با `ADMIN_PASSWORD` و نشست موقت ۸ ساعته.
- عملیات داده: `set`, `get`, `list`, `delete`, `batchSet`, `batchGet`.
- عملیات گروهی تا ۱۰۰ مورد؛ `batchSet` در یک تراکنش PostgreSQL اجرا می‌شود.
- محدودیت اندازه درخواست ۲۵۶ کیلوبایت، rate limit و CORS قابل تنظیم.
- اتصال HTTP keep-alive برای درخواست‌های متوالی.

## راه‌اندازی
Node.js 20+ و PostgreSQL لازم است.

1. نصب وابستگی‌ها:
```bash
npm install
```
2. متغیرهای `.env` را از روی `.env.example` بساز و تنظیم کن:
   - `DATABASE_URL`: آدرس PostgreSQL
   - `ADMIN_PASSWORD`: رمز مدیر با حداقل ۱۶ نویسه تصادفی
   - `CORS_ORIGINS`: فهرست originهای مجاز با کاما؛ برای نمونه `https://your-dashboard.example`
   - `PORT`: پورت سرویس (پیش‌فرض 8787)
3. اسکریپت `src/schema.sql` را روی دیتابیس اجرا کن.
4. اجرا:
```bash
npm run dev
```
برای production:
```bash
npm run build
npm start
```

## API مدیریتی
ورود مدیر:
```http
POST /_api/central/admin/session
Content-Type: application/json

{"password":"YOUR_ADMIN_PASSWORD"}
```
پاسخ شامل توکن نشست موقت است. آن را در درخواست‌های مدیریتی به‌صورت `Authorization: Bearer <token>` بفرست.

ساخت App و دریافت کلید:
```http
POST /_api/central/admin/apps
Authorization: Bearer <ADMIN_SESSION>
Content-Type: application/json

{"name":"My Game","type":"game"}
```
کلید فقط در پاسخ ساخت نمایش داده می‌شود. آن را در تنظیمات امن برنامه خود نگه دار؛ در کد عمومی وب یا مخزن GitHub قرار نده.

- `GET /_api/central/admin/apps` — فهرست Appهای فعال، بدون کلیدها
- `DELETE /_api/central/admin/apps/{appId}` — ابطال App و کلید آن

## API داده
تمام درخواست‌های داده باید کلید اختصاصی App را در هدر Authorization بفرستند. دیگر نیازی به ارسال `appId` از کلاینت نیست؛ سرور آن را از کلید معتبر استخراج می‌کند.

```http
POST /_api/central/data
Authorization: Bearer hc_live_YOUR_APP_KEY
Content-Type: application/json

{"action":"set","namespace":"default","key":"score","value":{"best":120}}
```

خواندن:
```json
{"action":"get","namespace":"default","key":"score"}
```
فهرست:
```json
{"action":"list","namespace":"default","limit":100}
```
نوشتن گروهی:
```json
{"action":"batchSet","namespace":"default","records":[{"key":"a","value":1},{"key":"b","value":2}]}
```
خواندن گروهی:
```json
{"action":"batchGet","namespace":"default","keys":["a","b"]}
```

## نکات امنیتی
- `ADMIN_PASSWORD` و کلیدهای App را فقط در Environment Variables / Secret Manager قرار بده.
- هرگز کلید اختصاصی را در کد فرانت‌اند عمومی، APK استخراج‌پذیر یا GitHub قرار نده؛ اپلیکیشن موبایل عمومی باید از لایه سرور خودش استفاده کند اگر کلید نیاز به محرمانگی دارد.
- کلید صادرشده فقط یک‌بار نمایش داده می‌شود؛ در صورت گم‌شدن، App را revoke و یک App/کلید تازه بساز.
- نشست مدیر در حافظه سرویس نگهداری می‌شود و با restart از بین می‌رود.
- مقدار پیش‌فرض `CORS_ORIGINS=*` فقط برای راه‌اندازی اولیه است؛ در production دامنه داشبورد را دقیق وارد کن.
- این سرویس API داده است؛ خودش VPS، IP عمومی، VPN tunnel یا سرور بازی provision نمی‌کند. این قابلیت‌ها نیازمند provider جدا و تأیید هزینه هستند.

## تست و بررسی
```bash
npm test
npm run typecheck
npm run build
```
`GET /_api/central/health` وضعیت اتصال دیتابیس را گزارش می‌کند.
