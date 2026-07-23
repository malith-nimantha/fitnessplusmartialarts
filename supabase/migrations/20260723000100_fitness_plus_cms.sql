create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.admin_users where user_id = auth.uid()) $$;

create table if not exists public.site_settings (
  id int primary key default 1 check (id = 1),
  contact_email text not null default 'fitnessplusmartialartuk@gmail.com',
  phone text not null default '07931 817959',
  location text not null default 'Enfield Island Village',
  updated_at timestamptz not null default now()
);
insert into public.site_settings(id) values (1) on conflict do nothing;

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  area text not null check (area in ('carousel','gallery')),
  title text not null default '',
  alt_text text not null default '',
  storage_path text not null unique,
  public_url text not null,
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.physio_services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  duration_minutes int,
  price_pence int not null check(price_pence >= 0),
  active boolean not null default true,
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  name text not null,
  description text not null default '',
  price_pence int not null check(price_pence >= 0),
  image_url text not null default '',
  active boolean not null default true,
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products(id) on delete cascade,
  size text not null,
  stock_qty int not null default 0 check(stock_qty >= 0),
  is_available boolean not null default true,
  unique(product_id,size)
);

alter table public.admin_users enable row level security;
alter table public.site_settings enable row level security;
alter table public.media enable row level security;
alter table public.physio_services enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;

create policy "public read settings" on public.site_settings for select using (true);
create policy "admin update settings" on public.site_settings for update using (public.is_admin()) with check (public.is_admin());
create policy "public read active media" on public.media for select using (active or public.is_admin());
create policy "admin manage media" on public.media for all using (public.is_admin()) with check (public.is_admin());
create policy "public read active physio" on public.physio_services for select using (active or public.is_admin());
create policy "admin manage physio" on public.physio_services for all using (public.is_admin()) with check (public.is_admin());
create policy "public read active products" on public.products for select using (active or public.is_admin());
create policy "admin manage products" on public.products for all using (public.is_admin()) with check (public.is_admin());
create policy "public read variants" on public.product_variants for select using (true);
create policy "admin manage variants" on public.product_variants for all using (public.is_admin()) with check (public.is_admin());
create policy "admin read own record" on public.admin_users for select using (user_id = auth.uid());

grant select on public.site_settings, public.media, public.physio_services, public.products, public.product_variants to anon;
grant select,insert,update,delete on public.site_settings, public.media, public.physio_services, public.products, public.product_variants, public.admin_users to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('site-media','site-media',true,20971520,array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public=true;

create policy "public read site media" on storage.objects for select using (bucket_id='site-media');
create policy "admin upload site media" on storage.objects for insert to authenticated with check (bucket_id='site-media' and public.is_admin());
create policy "admin update site media" on storage.objects for update to authenticated using (bucket_id='site-media' and public.is_admin()) with check (bucket_id='site-media' and public.is_admin());
create policy "admin delete site media" on storage.objects for delete to authenticated using (bucket_id='site-media' and public.is_admin());

insert into public.physio_services(name,description,duration_minutes,price_pence,sort_order) values
('Initial Assessment & Treatment','Comprehensive assessment followed by an individually tailored treatment plan.',60,6000,1),
('Follow-up Treatment','Progress review and continued hands-on treatment and rehabilitation.',45,5000,2),
('Therapeutic Massage','Targeted massage to support mobility, comfort and recovery.',45,5000,3),
('Ayurvedic Herbal Oil Massage','Traditional herbal oil treatment delivered in a clinical setting.',45,5000,4),
('Sports Massage','Performance-focused soft tissue treatment for active clients.',45,5000,5),
('Deep Tissue Massage','Focused treatment for muscular tightness and restricted movement.',45,5000,6),
('Stretch Therapy','Assisted mobility and flexibility work tailored to your needs.',45,5000,7),
('Personal Training','One-to-one strength, conditioning and movement coaching.',60,5000,8)
on conflict do nothing;

insert into public.products(id,name,description,price_pence,image_url,sort_order) values
('uniform','Tusah Embroidered Back Taekwondo Uniform','World Taekwondo-style dobok for training and grading.',1999,'assets/images/tusah-uniform.jpg',1),
('trunk','WTF Tusah Taekwondo Trunk-Protector','Reversible padded body protector for sparring.',2499,'assets/images/tusah-trunk-protector.jpg',2),
('head','WTF Tusah Taekwondo Headguard','Lightweight open-face head protection.',2499,'assets/images/tusah-headguard.jpg',3),
('forearm','WTF Tusah Taekwondo Forearm Guards','Low-profile forearm padding with secure straps.',1499,'assets/images/tusah-forearm.jpg',4),
('shin','WTF Tusah Taekwondo Shin Guards','Contoured shin protection for drills and sparring.',1499,'assets/images/tusah-shin.jpg',5),
('gloves','WTF Tusah Taekwondo Gloves','Padded open-finger gloves for hand protection.',1599,'assets/images/tusah-gloves.jpg',6),
('groin-m','WTF Tusah Taekwondo Groin Guard - Male','Supportive male groin protection.',1499,'assets/images/tusah-groin-male.jpg',7),
('groin-f','WTF Tusah Taekwondo Groin Guard - Female','Low-profile female groin protection.',1499,'assets/images/tusah-groin-female.webp',8)
on conflict (id) do update set name=excluded.name,description=excluded.description,price_pence=excluded.price_pence,image_url=excluded.image_url,sort_order=excluded.sort_order;

insert into public.product_variants(product_id,size,stock_qty,is_available)
select p.id, s.size, 10, true from public.products p cross join lateral (
  select unnest(case when p.id='uniform' then array['140cm','150cm','160cm','170cm','180cm','190cm','200cm','210cm'] else array['Small','Medium','Large'] end) size
) s on conflict(product_id,size) do nothing;
