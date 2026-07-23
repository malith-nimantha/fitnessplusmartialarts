# Fitness Plus — Supabase and Stripe setup

## What is already prepared

- `supabase/config.toml` — local Supabase project configuration.
- `supabase/migrations/20260723000100_fitness_plus_cms.sql` — database, RLS policies, Storage bucket, products, stock variants, physio services, and global contact settings.
- `admin.html` — secure administrator dashboard.
- `cms.js` — loads carousel, gallery, contact details, physio prices and store availability from Supabase.
- `supabase/functions/create-checkout-session` — server-side Stripe Checkout function. Prices are read from the database rather than trusted from the browser.

## Important security note

The administrator password is **not placed in the website source code**. Hard-coding it would expose it to every visitor. Create the administrator account in Supabase Authentication using:

- Email: `fitnessplusmartialartuk@gmail.com`
- Password: use the password supplied privately by the business owner, then change it after first login.

## 1. Create the hosted Supabase project

1. Create a project in the Supabase Dashboard, choosing a UK or nearby EU region.
2. Save the database password securely.
3. Open **Project Settings → API** and copy the Project URL and publishable/anon key.
4. Copy `supabase-config.example.js` to `supabase-config.js` and replace the placeholders. The publishable/anon key is safe in browser code when RLS policies are correctly enabled. Never put a service-role key in this file.

## 2. Install and use the CLI

Supabase's current npm method is project-local rather than global:

```bash
npm install --save-dev supabase
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

The requested `npm install -g supabase` and `npx plugins add supabase-community/supabase-plugin` were attempted in the build environment but did not complete. Supabase's official documentation now recommends installing the npm CLI as a project dev dependency and running it with `npx`.

This project was not previously initialized. A valid `supabase/` project structure and `config.toml` have now been added.

## 3. Create the administrator

1. In Supabase Dashboard, open **Authentication → Users → Add user**.
2. Add `fitnessplusmartialartuk@gmail.com` with the chosen password and mark the email confirmed.
3. Open SQL Editor and run:

```sql
insert into public.admin_users(user_id)
select id from auth.users where email = 'fitnessplusmartialartuk@gmail.com'
on conflict do nothing;
```

Only users in `admin_users` can modify website content.

## 4. Import the existing carousel and gallery images

After `db push`, use the service-role key only in your local terminal:

```bash
SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co" \
SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY" \
node scripts/import-existing-content.mjs
```

This uploads the current images to Supabase Storage and creates database records. Once imported, changes made in `admin.html` are permanent and visible globally.

## 5. Stripe Checkout

1. Create a Stripe account and obtain the secret key.
2. Link the Supabase project, then set the Edge Function secret:

```bash
npx supabase secrets set STRIPE_SECRET_KEY=sk_live_...
npx supabase functions deploy create-checkout-session
```

3. Test with a Stripe test key first. The website sends only product IDs, sizes and quantities. The Edge Function retrieves authoritative prices from Supabase and creates a Stripe-hosted Checkout Session.
4. Add a Stripe webhook before production if you want paid orders to reduce stock automatically and to store order records.

## 6. Authentication URLs

In Supabase Dashboard under **Authentication → URL Configuration**:

- Set Site URL to your final domain, such as `https://www.fitnessplusmartialart.co.uk`.
- Add your GitHub Pages preview URL and local development URL as allowed redirect URLs.

## 7. GitHub Pages and VistaPrint domain

- Upload the project files to a GitHub repository and enable GitHub Pages from the main branch/root.
- Add the custom domain in GitHub Pages settings.
- In VistaPrint DNS, enter the exact A/AAAA/CNAME records GitHub displays.
- Keep the domain registered at VistaPrint; only its DNS points to GitHub.
- GitHub Pages provides HTTPS after DNS verification.

## Recommended next steps

1. Create the hosted Supabase project and run the migration.
2. Create and authorise the administrator account.
3. Import the existing media.
4. Test all admin updates from a second browser/device.
5. Configure Stripe test mode and deploy the checkout function.
6. Add an orders table and Stripe webhook for fulfilment and automatic stock reduction.
7. Enable MFA for the administrator account and replace the initial password.

### Optional command-line administrator creation

Instead of using the Dashboard, you can create/authorise the account locally without storing the password in source control:

```bash
SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co" \
SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY" \
ADMIN_EMAIL="fitnessplusmartialartuk@gmail.com" \
ADMIN_PASSWORD="YOUR_PRIVATE_INITIAL_PASSWORD" \
npm run create:admin
```

Run this only on a trusted computer. Never commit the service-role key or password.
