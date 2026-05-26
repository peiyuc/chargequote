# ChargeQuote SEO MVP

Static MVP for an EV charger installation cost calculator and lead generation site.

## What is included

- Interactive EV charger installation cost estimator
- Lead capture form with a Vercel API route for Supabase storage
- SEO-ready content sections for cost guides and location pages
- No build step and no package install required

## Run locally

```bash
npm run dev
```

Open:

```text
http://localhost:4174
```

## Validate before deploy

```bash
npm run validate
```

The validator checks required SEO tags, internal links, `robots.txt`, and `sitemap.xml`.

## Analytics

Static pages include the Vercel Web Analytics script:

```html
<script defer src="/_vercel/insights/script.js"></script>
```

Enable Web Analytics in the Vercel project dashboard to view visitors and page views.

Before production launch, replace every temporary canonical and sitemap URL with your real domain.

```bash
npm run set-site-url -- https://yourdomain.com
npm run validate
```

## Next monetization steps

1. Add 20 more SEO pages under `/cost-guides/` and `/locations/`.
2. Add Google Search Console and analytics.
3. Contact electricians and EV charger installers in target states.
4. Sell qualified leads by zip code and project type.

## Lead capture backend

The form posts to `/api/leads`. On Vercel, this runs `api/leads.js`, saves the lead to Supabase, and optionally sends an email through Resend.

For local static preview with `python3 -m http.server`, `/api/leads` does not exist, so the frontend falls back to browser local storage.

### Supabase setup

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL editor.
3. Add the environment variables from `.env.example` to Vercel.
4. Redeploy the Vercel project.
5. Visit `/api/leads` and confirm `supabaseConfigured` is `true`.

Required:

```text
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
```

Optional email alerts:

```text
RESEND_API_KEY
LEAD_NOTIFY_TO
LEAD_NOTIFY_FROM
```

Detailed setup:

```text
docs/resend-setup.md
```

### Vercel environment variables

```bash
npx vercel env add SUPABASE_URL production
npx vercel env add SUPABASE_SERVICE_ROLE_KEY production
npx vercel env add RESEND_API_KEY production
npx vercel env add LEAD_NOTIFY_TO production
npx vercel env add LEAD_NOTIFY_FROM production
npx vercel deploy --prod --yes
```

Use the Supabase `service_role` key only on the server. Never expose it in frontend JavaScript.
