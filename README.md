# Higher Path by ReckonIT Edu

Higher Path is a local MVP for capturing school-attributed study-abroad interest from students in Classes 9–12.

## Run locally

With Node.js 24 or later:

```sh
npm ci
npm start
```

- Student welcome page at <http://localhost:4173/s/greenwood>
- School dashboard at <http://localhost:4173/dashboard>
- Demo dashboard access code is `greenwood-demo`

Use fictional student details. Any sample 10-digit Indian mobile number starting with 6–9 can be used. The verification screen displays the temporary code. The SQLite database lives at `data/study.sqlite` by default. `STUDY_DB=:memory:` starts a temporary demo.

## What the demo covers

Students choose a guidance goal, verify a sample mobile number, select study goals, consent to follow-up, and submit. Each school/mobile pair counts as one registration. The server scores intent using class, timeline, budget readiness, and passport readiness. The student can then open the starter kit, reserve a local demo slot, or submit a callback request.

At the study goals step, students can explore countries and courses, estimate costs from their own figures, check profile readiness, and explore fields based on a career interest. They can continue with partial answers or skip the step.

The school dashboard shows total registrations, high-intent count, class distribution, and destination counts. It provides a share link and QR code. The dashboard API returns aggregate data. With the default configuration, the QR points at localhost.

## Configuration and rollout

The local instance supports one school. Set `SCHOOL_NAME`, `SCHOOL_SLUG`, and `SCHOOL_PASSWORD` to try a different school, or set `PORT` to change the listening port. When `COUNSELLOR_WHATSAPP` is set to a number with its country code, the confirmation page offers a click-to-chat link. The app does not send WhatsApp messages.

Before a school pilot, add live SMS verification, confirmation messaging, a counsellor queue or CRM integration, and a live calendar. School provisioning, production authentication, consent and data handling for students, and deployment also remain open. Production mode is disabled in this build.

## Study planner

After submitting, open **My study planner** for progressive profile building, the GPA/CGPA calculator, parent contact and sharing, referrals, sample marksheets, school letter drafts, education loan research, and live sessions. Parent contact and marksheets are private to the registered student session in this demo and are excluded from school reporting.

Use **Save and finish later** to retain study choices on the same browser. Contact details are entered again when resuming. The calendar reminder downloads an event for the next evening. Optional browser push requires a running server with `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT` set, plus notification permission. The reminder is scheduled 24 hours after opt-in. A secure origin is required outside localhost. Without push configuration, the calendar option is available.

To supply approved content, point `STUDY_CONTENT` to a local JSON file with any of these arrays:

- `webinars` with an `id` (lowercase letters, digits, or hyphens), `title`, and ISO 8601 `starts` timestamp.
- `alumni` with a `title`, approved display `name`, and `story`.
- `letterTemplates` with a `university` and a plain-text `body`. Template placeholders are `{{student}}`, `{{school}}`, `{{university}}`, and `{{programme}}`.

Without supplied content, students can register general session interest and download a general school letter draft. The app saves registrations locally. Session invites and notifications about new events require an external messaging integration.

Step 4 also includes native versions of ReckonIT Edu’s Stream Selector Quiz, Career Awareness Expander, and Abroad Destination Matcher. The results are computed locally in the browser. Students can apply individual suggestions to their onboarding answers. The destination tool ranks research options using broad cost tiers and preferences and links to official guides. Career results link to official pay and outlook resources by market.
