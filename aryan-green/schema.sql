create extension if not exists pgcrypto;

create table if not exists public.site_settings (
  id integer primary key check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.site_settings(id,data) values
(1, '{"brand_name":"آریا گرین","hero_tag":"تازه از گلخانه، مستقیم برای شما","hero_title":"تازگیِ گلخانه، طعمِ واقعی میوه","hero_text":"از گلخانه تا سفره شما؛ میوه‌های تازه و خوش‌طعم را مستقیم از ما تهیه کنید.","products_title":"میوه‌ها و محصولات گلخانه‌ای","products_subtitle":"محصولات تازه و روز ما را ببینید","about_title":"از دل گلخانه تا خانه شما","about_text":"در آریا گرین، تازگی و کیفیت اولویت ماست.","about_image":"","contact_title":"با ما در ارتباط باشید","contact_text":"برای پرسش و پیگیری سفارش با ما تماس بگیرید.","contact_phone":"","footer_text":"© تمامی حقوق برای این فروشگاه محفوظ است.","custom_texts":{}}'::jsonb)
on conflict (id) do nothing;

create table if not exists public.site_admins (
  phone_number text primary key,
  created_at timestamptz not null default now()
);
-- After creating the project, add the verified owner's phone in E.164 format from SQL Editor:
-- insert into public.site_admins(phone_number) values ('+COUNTRYCODEPHONENUMBER');

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  price numeric(14,2) not null default 0 check (price >= 0),
  unit text not null default '',
  image_url text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  customer_phone text not null default '',
  product_id uuid not null references public.products(id) on delete restrict,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  note text not null default '',
  status text not null default 'در انتظار بررسی',
  created_at timestamptz not null default now()
);
create index if not exists orders_user_id_created_at_idx on public.orders(user_id, created_at desc);
create index if not exists orders_product_id_idx on public.orders(product_id);

create or replace function public.set_order_product_snapshot()
returns trigger language plpgsql set search_path = public
as $$
begin
  select p.name, p.price into new.product_name, new.unit_price
  from public.products p where p.id = new.product_id and p.active = true;
  if not found then raise exception 'محصول در دسترس نیست'; end if;
  new.status := 'در انتظار بررسی';
  new.customer_phone := coalesce(((select auth.jwt()) ->> 'phone'), '');
  return new;
end;
$$;
drop trigger if exists orders_product_snapshot on public.orders;
create trigger orders_product_snapshot before insert on public.orders
for each row execute function public.set_order_product_snapshot();

alter table public.site_settings enable row level security;
alter table public.site_admins enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;

create policy "settings public read" on public.site_settings for select to anon, authenticated using (true);
create policy "settings admin update" on public.site_settings for update to authenticated
using (exists (select 1 from public.site_admins a where a.phone_number = ((select auth.jwt()) ->> 'phone')))
with check (exists (select 1 from public.site_admins a where a.phone_number = ((select auth.jwt()) ->> 'phone')));
create policy "settings admin insert" on public.site_settings for insert to authenticated
with check (exists (select 1 from public.site_admins a where a.phone_number = ((select auth.jwt()) ->> 'phone')));

create policy "admins read own row" on public.site_admins for select to authenticated
using (phone_number = ((select auth.jwt()) ->> 'phone'));
create policy "admins update own row" on public.site_admins for update to authenticated
using (phone_number = ((select auth.jwt()) ->> 'phone')) with check (true);

create policy "products public read" on public.products for select to anon using (active = true);
create policy "products authenticated read" on public.products for select to authenticated
using (active = true or exists (select 1 from public.site_admins a where a.phone_number = ((select auth.jwt()) ->> 'phone')));
create policy "admin insert products" on public.products for insert to authenticated
with check (exists (select 1 from public.site_admins a where a.phone_number = ((select auth.jwt()) ->> 'phone')));
create policy "admin update products" on public.products for update to authenticated
using (exists (select 1 from public.site_admins a where a.phone_number = ((select auth.jwt()) ->> 'phone')))
with check (exists (select 1 from public.site_admins a where a.phone_number = ((select auth.jwt()) ->> 'phone')));
create policy "admin delete products" on public.products for delete to authenticated
using (exists (select 1 from public.site_admins a where a.phone_number = ((select auth.jwt()) ->> 'phone')));

create policy "customer create own orders" on public.orders for insert to authenticated
with check (user_id = (select auth.uid()));
create policy "customer read own or admin all orders" on public.orders for select to authenticated
using (user_id = (select auth.uid()) or exists (select 1 from public.site_admins a where a.phone_number = ((select auth.jwt()) ->> 'phone')));
create policy "admin update orders" on public.orders for update to authenticated
using (exists (select 1 from public.site_admins a where a.phone_number = ((select auth.jwt()) ->> 'phone')))
with check (exists (select 1 from public.site_admins a where a.phone_number = ((select auth.jwt()) ->> 'phone')));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('product-images','product-images',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true, file_size_limit=5242880, allowed_mime_types=array['image/jpeg','image/png','image/webp'];
create policy "public read product images" on storage.objects for select to anon, authenticated
using (bucket_id = 'product-images');
create policy "admin upload product images" on storage.objects for insert to authenticated
with check (bucket_id = 'product-images' and exists (select 1 from public.site_admins a where a.phone_number = ((select auth.jwt()) ->> 'phone')));
create policy "admin update product images" on storage.objects for update to authenticated
using (bucket_id = 'product-images' and exists (select 1 from public.site_admins a where a.phone_number = ((select auth.jwt()) ->> 'phone')))
with check (bucket_id = 'product-images' and exists (select 1 from public.site_admins a where a.phone_number = ((select auth.jwt()) ->> 'phone')));
create policy "admin delete product images" on storage.objects for delete to authenticated
using (bucket_id = 'product-images' and exists (select 1 from public.site_admins a where a.phone_number = ((select auth.jwt()) ->> 'phone')));

grant usage on schema public to anon, authenticated;
grant select on public.site_settings, public.products to anon, authenticated;
grant insert, update on public.site_settings to authenticated;
grant select, update on public.site_admins to authenticated;
grant select, insert, update, delete on public.products to authenticated;
grant select, insert, update on public.orders to authenticated;

-- Live catalog, appearance and order-status updates.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='products') then alter publication supabase_realtime add table public.products; end if;
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='site_settings') then alter publication supabase_realtime add table public.site_settings; end if;
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='orders') then alter publication supabase_realtime add table public.orders; end if;
  end if;
end $$;

-- Private records must not be readable through the public API.
revoke all privileges on table public.orders, public.site_admins from anon, public;
grant select, update on public.site_admins to authenticated;
grant select, insert, update on public.orders to authenticated;
