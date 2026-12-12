# Higher Path by ReckonIT Edu

A school-distributed, mobile-first web app (PWA) that captures study-abroad leads from Indian students in Classes 9–12. Every registration is tagged to the school whose link or QR code the student used.

**Stack (near-zero monthly cost):** Vite static front end and Netlify Functions on Netlify's free tier, Postgres on Supabase's free tier, mock OTP for now (MSG91 or Firebase SMS ready to switch on), WhatsApp click-to-chat links, optional Cal.com/Calendly booking, and optional PostHog analytics.

Going live? Follow **[docs/SETUP.md](docs/SETUP.md)**. It lists every account and key you need.

## Local preview (no accounts needed)

Run the whole app on your own computer with mock OTP and local data. You don't need Supabase, Netlify, or any SMS service.

1. Install **Node.js 18.17 or later** (the "LTS" download from [nodejs.org](https://nodejs.org) is best). Check with `node -v`.
2. Get the code: `git clone https://github.com/Amydeep628/higher-path.git`, or on GitHub click **Code → Download ZIP** and unzip it. Until this version is merged, use the `claude/project-thread-ga8goj` branch: `git checkout claude/project-thread-ga8goj` (and run `npm install` again after switching).
3. Open a terminal in the `higher-path` folder and run:

   ```sh
   npm install
   npm start
   ```

   The student page opens in your browser. Press `Ctrl+C` in the terminal to stop.

| Page | Address | Sign-in |
|---|---|---|
| Student sign-up | <http://localhost:4173/s/greenwood> | The OTP code is shown on screen |
| School dashboard | <http://localhost:4173/dashboard> | School code `greenwood`, access code `greenwood-demo` |
| Admin (lead queue, add schools) | <http://localhost:4173/admin> | Password `local-admin-password` |

Students, leads, and schools you add are saved in a `.local-data` folder and are still there the next time you run `npm start`.

- **Try it on your phone:** run `npm run phone` instead, with your phone on the same Wi-Fi. Open the "Network" address it prints, followed by `/s/greenwood`. QR codes from the dashboard then point to that address too.
- **Start fresh:** stop the app, run `npm run reset`, and start it again.
- **Run the tests:** `npm test`.

## What's in the app

**Students** (`/s/<school-code>`): co-branded welcome ("In association with <school>"), a short progressive form (goal, details, SMS OTP, study goals, review), explicit consent, then a confirmation page with the starter kit, WhatsApp link to a counsellor, booking or callback request, and the study planner. Optional tools along the way: stream quiz, career explorer, destination matcher, country and course explorer, cost and scholarship estimator, profile readiness check. English and Hindi. Drafts can be saved on the device, with calendar or browser reminders.

**Lead scoring:** each lead is scored High, Medium, or Low from class, timeline, budget clarity, funding, passport status, and destination choice (`intentFor` in `server/api.js`).

**Schools** (`/dashboard`): sign in with school code and access code. They see aggregate numbers only (total, high-intent count, class split, top destinations), copy their link, download their QR code, and download a summary CSV. They never see student names or contact details.

**Your team** (`/admin`): lead queue sorted by intent with tap-to-call and WhatsApp links, status tracking (new, contacted, counselling, applied, closed), filters by school and intent, CSV export, and a form to add schools. The `lead_queue` view in Supabase gives the same list in the Table Editor.

## Project layout

```
index.html            App shell (Vite entry)
src/                  Front-end modules and styles
public/               Static files: logo, icons, manifest, service worker, font
server/               API logic shared by Netlify and the dev server
netlify/functions/    api.mjs (all /api routes) and reminders.mjs (scheduled every 15 min)
supabase/schema.sql   Database tables; run once in the Supabase SQL editor
test/                 API tests (run against in-memory Postgres)
```

## Planner content

Webinars, alumni stories, and university letter templates live in `server/content.js`. Add approved entries there and redeploy.
