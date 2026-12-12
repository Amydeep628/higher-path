# Going live: accounts, keys and steps

Everything below has a free tier. The only running cost is SMS for OTP, plus a domain if you want one.

| Service | What it's for | Cost |
|---|---|---|
| Netlify | Hosts the app and runs the API functions | Free tier |
| Supabase | Postgres database for schools and leads | Free tier (500 MB). Free projects pause after 7 days with no traffic; open the dashboard to resume |
| MSG91 **or** Firebase | Sends the OTP SMS (later; the app uses mock OTP for now) | Paid per SMS (see step 3) |
| Cal.com or Calendly | Counsellor booking page (optional) | Free tier |
| PostHog | Funnel and drop-off analytics (optional) | Free tier |

## 1. Supabase (database)

1. Create a project at [supabase.com](https://supabase.com). Choose the **Mumbai (ap-south-1)** region and save the database password.
2. Open **SQL Editor → New query**, paste all of [`supabase/schema.sql`](../supabase/schema.sql), and click **Run**.
3. Open **Connect** (top bar) → **Connection string** → **Transaction pooler** (port 6543). Copy it and put your database password in it. This is `DATABASE_URL`.

You don't need the Supabase API keys. Row level security blocks the public API; only the Netlify functions can read data.

## 2. Netlify (hosting)

1. At [netlify.com](https://netlify.com), choose **Add new site → Import an existing project → GitHub**, and pick `higher-path`. The build settings come from `netlify.toml`.
2. In **Site configuration → Environment variables**, add:

| Variable | Value |
|---|---|
| `DATABASE_URL` | From Supabase step 3 |
| `SESSION_SECRET` | A random string of 32+ characters (`openssl rand -base64 48`) |
| `ADMIN_PASSWORD` | Password for `/admin`, 12+ characters |
| `PUBLIC_URL` | Your site address, such as `https://higherpath.netlify.app` (used in school links and QR codes) |
| `OTP_PROVIDER` | Leave unset or `demo` for mock OTP. Later `msg91` or `firebase` (see step 3) |
| `COUNSELLOR_WHATSAPP` | Counsellor's WhatsApp number with country code, such as `919876543210` |

3. Deploy. Then open `https://<your-site>/admin`, sign in, and add your first school. Its student link is `/s/<school-code>`; its QR code and dashboard are under `/dashboard`.

## 3. SMS OTP (later)

**For now the app uses mock OTP:** no SMS is sent, and the six-digit code is shown on the verification screen, so mobile numbers are not actually verified. This is the default when `OTP_PROVIDER` is unset or `demo`. When you're ready for real verification, pick one option below and set `OTP_PROVIDER`; no code changes are needed.

### Option A: MSG91 (cheapest per SMS)

Indian rules (TRAI DLT) require every business SMS sender to register. This takes a few days.

1. Sign up at [msg91.com](https://msg91.com) and complete DLT registration (entity, sender ID, and an OTP template) through MSG91's guided flow.
2. In MSG91, create an **OTP template** linked to your DLT template. Copy its template ID.
3. Copy your **Authkey** from the API section.
4. In Netlify set `OTP_PROVIDER=msg91`, `MSG91_AUTH_KEY`, and `MSG91_TEMPLATE_ID`.

### Option B: Firebase Phone Auth (fastest to start)

No DLT paperwork, but Google charges about **US$0.07 per SMS to India** after the first 10 per day, and it needs the paid Blaze plan (a card on file).

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com) and upgrade it to **Blaze**. Set a budget alert in Google Cloud Billing.
2. **Authentication → Sign-in method**: enable **Phone**.
3. **Authentication → Settings → SMS region policy**: allow only **India**.
4. **Authentication → Settings → Authorized domains**: add your Netlify domain.
5. **Project settings → Your apps → Add web app**, and copy the config values.
6. In Netlify set `OTP_PROVIDER=firebase`, `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, and `FIREBASE_APP_ID`.

Both options are protected by limits: 4 codes per number per hour, 12 per network address per hour, and `OTP_DAILY_LIMIT` (default 300) per day for the whole site.

## 4. Optional extras

- **Booking:** create a free 15-minute event on [cal.com](https://cal.com) or Calendly and set `BOOKING_URL` to its link. Without it, students pick from built-in weekday slots (4:00–5:30 pm IST) that appear in `/admin`.
- **WhatsApp community:** set `WHATSAPP_COMMUNITY_URL` to your invite link.
- **Analytics:** create a free [PostHog](https://posthog.com) project and set `POSTHOG_KEY` (and `POSTHOG_HOST=https://eu.i.posthog.com` if you chose the EU region). Events: `landing_viewed`, `step_viewed`, `otp_sent`, `otp_verified`, `lead_submitted` (with intent), and `handoff`. They carry the school code and never any personal details.
- **Browser reminders:** run `npx web-push generate-vapid-keys` and set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT` (`mailto:` your email).
- **Visitors without a school link:** they join the built-in `direct` school, so the home page works with no setup. Set `DEFAULT_SCHOOL` to send them to another school instead.
- **Custom domain:** add it in Netlify → Domain management, then update `PUBLIC_URL`.

## 5. Before the first school pilot

- Review the privacy notice at `/privacy` and the consent wording on the review step with your legal adviser (Digital Personal Data Protection Act, 2023). Students may be minors.
- Test the full flow on a real phone with your own number.
- Print the school's QR from `/dashboard` and check it scans.
