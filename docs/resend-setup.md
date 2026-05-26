# Resend Email Alerts

ChargeQuote can send an email whenever a new lead is saved.

## 1. Create a Resend API key

Open Resend, then create an API key:

```text
https://resend.com/api-keys
```

## 2. Verify a sending domain

For production, verify a domain such as:

```text
chargequote.com
```

Resend will show DNS records to add at your DNS provider.

## 3. Add Vercel environment variables

```bash
npx vercel env add RESEND_API_KEY production
npx vercel env add LEAD_NOTIFY_TO production
npx vercel env add LEAD_NOTIFY_FROM production
npx vercel deploy --prod --yes
```

Recommended values:

```text
LEAD_NOTIFY_TO=your-email@example.com
LEAD_NOTIFY_FROM=ChargeQuote <leads@chargequote.com>
```

## 4. Check status

Open:

```text
https://chargequote.com/api/leads
```

Expected after setup:

```json
{
  "ok": true,
  "supabaseConfigured": true,
  "emailConfigured": true
}
```
