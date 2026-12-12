# Higher Path by ReckonIT Edu

A mobile-first career discovery app (PWA) for Indian students in Classes 8–12 and their parents. Orbi, a wizard guide, opens the app, reads each student's interests into a Future Card, and leads them through a Career Discovery Programme, a Report Card Calculator and a free call with a Higher Path career counsellor. Every student and parent who signs in is a lead for the counselling team. Schools can also use it with class codes and staff dashboards, and the original study-abroad sign-up and tools are still there.

**Stack (near-zero monthly cost):** Vite static front end and Netlify Functions on Netlify's free tier, Postgres on Supabase's free tier, mock OTP for now (MSG91 or Firebase SMS ready to switch on), WhatsApp click-to-chat links, optional Cal.com/Calendly booking, and optional PostHog analytics.

Going live? Follow **[docs/SETUP.md](docs/SETUP.md)**. It lists every account and key you need.

## Local preview (no accounts needed)

Run the whole app on your own computer with mock OTP and local data. You don't need Supabase, Netlify, or any SMS service.

1. Install **Node.js 18.17 or later** (the "LTS" download from [nodejs.org](https://nodejs.org) is best). Check with `node -v`.
2. Get the code: `git clone https://github.com/Amydeep628/higher-path.git`, or on GitHub click **Code → Download ZIP** and unzip it. Until this version is merged, use the `claude/project-thread-a1dnyc` branch: `git checkout claude/project-thread-a1dnyc` (and run `npm install` again after switching).
3. Open a terminal in the `higher-path` folder and run:

   ```sh
   npm install
   npm start
   ```

   The student page opens in your browser. Press `Ctrl+C` in the terminal to stop.

| Page | Address | Sign-in |
|---|---|---|
| Career app, direct (B2C) | <http://localhost:4173/> | Student or parent; the OTP code is shown on screen |
| Career app, school link | <http://localhost:4173/s/greenwood> | Class codes `GRN08A`, `GRN10A`, `GRN12A` |
| School staff | <http://localhost:4173/school> | School `greenwood`; logins `principal` / `greenwood-demo`, `teacher-demo` / `teacher-demo-code`, `counsellor-demo` / `counsellor-demo-code` |
| Study abroad sign-up | <http://localhost:4173/s/greenwood/abroad> | The OTP code is shown on screen |
| Free tools | <http://localhost:4173/s/greenwood/tools> | None. Resources unlock after sign-up |
| School dashboard | <http://localhost:4173/dashboard> | School code `greenwood`, access code `greenwood-demo` |
| Admin (lead queue, add schools) | <http://localhost:4173/admin> | Password `local-admin-password` |

Students, leads, and schools you add are saved in a `.local-data` folder and are still there the next time you run `npm start`.

- **Try it on your phone:** run `npm run phone` instead, with your phone on the same Wi-Fi. Open the "Network" address it prints, followed by `/s/greenwood`. QR codes from the dashboard then point to that address too.
- **Start fresh:** stop the app, run `npm run reset`, and start it again.
- **Run the tests:** `npm test`.

## What's in the app

### Career discovery app (new, the default page)

**Opening:** a 20-second animated intro with Orbi and original music generated in the browser (no audio file; it starts only after a tap, as iPhone and Android require). Skippable. To use a produced video instead (for example one made with an AI video tool), put it at `public/orbi-intro.mp4`.

**Sign-in:** choose student or parent, then mobile OTP (mock by default), then basic details. Students can add a school class code and a parent's number. A parent whose child isn't on the app yet can start for them.

**Students:** Orbi's 5-card reading gives a Future Card (interest type plus three careers) that can be shared as a story-sized image. Then four tabs:
- **Quests:** the Career Discovery Programme by class, in four seasons a year (Spark, Explore, Try, Reflect and plan), including a 10-item personality snapshot, a future-skills map and, for Class 10, a stream plan that compares interests and marks.
- **Careers:** 36 career cards, 12 of them emerging careers for the 2027+ cohorts (AI, climate, EV, space, creator economy), with subjects, entrance routes and future skills.
- **Marks:** the Report Card Calculator for CBSE, ICSE, ISC, NIOS and five state boards: overall, best five with must-count subjects, PCM/PCB, CBSE grades, an estimated US GPA range, the German grade, a university requirement check, and CBSE Class 10's second exam.
- **Me:** personality snapshot, milestone status and certificate, parent's number.

**Parents:** see each child's Future Card, careers, quest progress and marks (not their written answers), take the reading with their child, sign the Class 10 or 12 plan, and use the calculator.

**The lead:** "Book a free call" appears on the home screen, Me and the parent view. Requests land in `/admin` under **Career discovery leads**, sorted Hot, Warm or Cold (`warmth` in `server/discover.js`), with tap-to-call, WhatsApp, the parent's number, status tracking and CSV export.

**Schools** (`/school`): the principal adds sections (each gets a class code) and staff, and sees completion, interest spread, Class 10 stream readiness and a CSV and print report. Class teachers see their sections' progress only. Counsellors see flagged students, individual answers and the personality snapshot, keep private notes and sign off milestones.

Programme and career content is in `src/discover/content.js`; board rules and conversions are in `src/discover/marks.js`. Both are plain data to review and edit.

### Study abroad sign-up and tools

**Students** (`/s/<school-code>/abroad`, Classes 8–12): co-branded welcome ("In association with <school>"), a short progressive form (goal, details, SMS OTP, study goals, review), explicit consent, then a confirmation page with the starter kit, WhatsApp link to a counsellor, booking or callback request, and the study planner. Optional tools along the way: stream quiz, career explorer, destination matcher, country and course explorer, cost and scholarship estimator, profile readiness check. English and Hindi. Drafts can be saved on the device, with calendar or browser reminders.

**Free tools** (`/s/<school-code>/tools`): career explorer that starts by asking the student's stage (Classes 8–10 discover and explore, Classes 11–12 decide and plan, undergraduate prepare and progress) and then shows the steps for that stage, cost and scholarship estimator (step by step), eligibility checker, country and course explorer with shortlist and compare, career interest quiz, CGPA/GPA calculator, and education loan check. Each also has its own address, such as `/s/greenwood/tools/cost`. They work before sign-up, and four of them also open from the tool orbit during sign-up. Results are kept on the student’s device and sent with the profile (afterwards they are sent straight away), so counsellors see them in the admin lead queue and CSV. Every result ends with “Talk to a counsellor”: before sign-up it opens the form with answers filled in; after sign-up it saves a callback request. Five free guides (checklist, country comparison, SOP tips, IELTS/TOEFL roadmap, and a personal profile report) unlock after sign-up.

**Rough figures:** every cost, eligibility band, and exchange rate is our own estimate in `src/tools/data.js`, labelled “Rough estimate” in the app. Update that one file to change them.

**Lead scoring:** each lead is scored High, Medium, or Low from class, timeline, budget clarity, funding, passport status, destination choice, and tool use: two or more tools, a strong eligibility or loan result, or asking for a counsellor from a tool (`intentFor` in `server/api.js`).

**Schools** (`/dashboard`): sign in with school code and access code. They see aggregate numbers only (total, high-intent count, class split, top destinations), copy their link, download their QR code, and download a summary CSV. They never see student names or contact details.

**Your team** (`/admin`): lead queue sorted by intent with tap-to-call and WhatsApp links, status tracking (new, contacted, counselling, applied, closed), filters by school and intent, CSV export, and a form to add schools. The `lead_queue` view in Supabase gives the same list in the Table Editor.

## Project layout

```
index.html            App shell (Vite entry)
src/                  Front-end modules and styles
src/tools/            Free tools, their rough figures (data.js) and Hindi text (hindi.js)
src/discover/         Career discovery app: Orbi intro, student and parent app, staff portal, content and marks rules
public/               Static files: logo, icons, manifest, service worker, font
server/               API logic shared by Netlify and the dev server
netlify/functions/    api.mjs (all /api routes) and reminders.mjs (scheduled every 15 min)
supabase/schema.sql   Database tables; run once in the Supabase SQL editor
test/                 API tests (run against in-memory Postgres)
```

## Updating an existing Supabase database

This version adds tables for the career discovery app (`students`, `staff`, `sections`, `future_cards`, `quest_progress`, `saved_careers`, `marks`, `milestones`, `counsellor_notes`, `counselling_requests`) and a `direct` school for students who come without a school link. Run `supabase/schema.sql` again in the Supabase SQL editor; it only creates what is missing.

## Planner content

Webinars, alumni stories, and university letter templates live in `server/content.js`. Add approved entries there and redeploy.
