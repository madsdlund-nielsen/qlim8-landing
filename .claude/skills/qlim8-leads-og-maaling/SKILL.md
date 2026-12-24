---
name: qlim8-leads-og-maaling
description: Brug når du ændrer Book demo og demo-dialogen, kontaktformularen, whitepaper-slide-in'en, samtykke, cookieless analytics og events eller et CTA-link på qlim8.com. Gælder DemoDialog, DEMO_HREF, kalenderrammen og dens CSP i nginx.conf, /kontakt, telefonnummer og nyhedsbrev, src/content/cta.ts, SlideIn og localStorage, trackSiteEvent, SITE_EVENT_NAMES, data-site-event, /api/site-events og GA4 generate_lead.
---

# Leads og måling: demo, kontakt, slide-in og analytics

The ways in besides buying a package, and how they are measured. Prices,
packages, signup links and what copy may not say are in the skill
`qlim8-priser-og-signup`.

The other ways in stay: **Book demo** (`DEMO_HREF`, `/kontakt?emne=demo`; a
plain link, so the contact form with "Book en demo" preselected is the no-JS
fallback). With JavaScript `DemoDialog` (`src/components/public/DemoDialog.tsx`,
mounted once in `app/layout.tsx`) catches a click on any such link in the capture
phase, bundled and CMS-published copy alike, and opens a dialog instead, in
four steps ("Trin X af 4") and a thank-you. (1) The e-mail alone, posted at once
to `POST /api/contact` (`topic: "demo"`, no name), so a visitor who never
finishes is still a lead; the app answers with the lead's `id`. (2) The booking
calendar, framed: `DEMO_BOOKING_EMBED_URL` in `src/content/cta.ts` (the Google
Calendar appointment page in its embeddable `?gv=true` form, the redirect target
of the short link), with `DEMO_BOOKING_URL` (the short link) under it as "Åbn
kalenderen i en ny fane", the way out when the frame does not load. The booking
itself happens inside Google's page, which asks for name and e-mail again; the
dialog cannot see it, so "Fortsæt" is always available and the thank-you never
claims a time was booked. (3) Name, company and phone, held in the browser only.
(4) Number of employees (`EMPLOYEE_BANDS`, the app slide-in's four bands, now a
select) and job title, sent with step 3's fields to the lead
(`POST /api/contact/<id>/details`, through the same-origin proxy
`app/api/contact/[id]/details/route.ts`, which rejects a non-UUID id with 404 and
forwards to qlim8-app's `POST /api/public/contact/<id>/details`; the payload is
built by `detailsPayload`). Closing the dialog on step 4 sends what is filled in
once (`keepalive`), and a failed details request never blocks step 5: the
booking is what matters. (5) Thanks, with the film on `/demo` (`DEMO_VIDEO_HREF`,
`public/demo/qlim8-demo.mp4`, copied from qlim8-app's `demo/`) offered as an
extra and the phone number. An app that predates the lead `id` skips the details
request. Events: `demo_dialog_opened`, `demo_requested` (step 1), and
`demo_details_sent` with the band (step 4); add a name to `SITE_EVENT_NAMES` in
qlim8-app's `shared/siteEvents.ts` first. **The frame needs the CSP:**
`nginx.conf` has `frame-src https://calendar.google.com`, and the nginx
container only re-reads that file when it reloads (every 6 hours) and a
single-file bind mount can keep the old inode after the copy, so `deploy.yml`
compares the checksum of `nginx.conf` with `.nginx.conf.sha` on the host and
restarts the nginx container when it changed. A demo lasts 30 minutes; copy that
names the length says 30. A demo CTA
needs no code: write the link as `DEMO_HREF` (the rule is `isDemoHref` in
`src/lib/demoDialog.ts`, tested in `demoDialog.test.ts`); `openDemoDialog()`
opens it from a button. **The contact form** on
`/kontakt` (`src/components/public/ContactForm.tsx`, posted to the
same-origin proxy `app/api/contact/route.ts`, which forwards to qlim8-app's
`POST /api/public/contact`; a sent form fires GA4 `generate_lead`), **the
phone number** +45 93 90 13 84, and **the newsletter**. `src/content/cta.ts`
is the single source for their links (`DEMO_CTA`, `PHONE_CTA`,
`CONTACT_HREF`, `LOGIN_URL`, `FREE_START_CTA`). A CTA imports its target from
there rather than spelling out an href. "Log ind" stays in the header for
existing customers (`app.qlim8.com/auth`).

**The whitepaper slide-in** (`src/components/public/SlideIn.tsx`, mounted once in
`app/layout.tsx`) offers the whitepaper "Din første VSME-rapport" in five steps
(welcome, name and email, two questions, phone, topics) and then the VSME
template as a follow-up. It opens on the first of 8 seconds, 50% scroll or exit
intent, waits while the cookie banner is unanswered (`CONSENT_CHANGED` in
`src/lib/consent.ts`, dispatched by `CookieConsent`) and minimises to a pill when
closed. It never shows on `/kontakt`, `/priser`, `/nyhedsbrev`, the legal pages,
`/docs`, `/api` or a `.md` route (`isHiddenRoute` in `src/lib/slideIn.ts`).
Session state is in sessionStorage; `signedUp`, `dismissCount` and
`lastDismissAt` go to localStorage **only with marketing consent**, and after 3
closed visits it starts as the pill for 30 days. The logic is in
`src/lib/slideIn.ts` (tested in `slideIn.test.ts`), the copy in
`src/content/slideIn.ts`. It posts through the same-origin proxies
`app/api/whitepaper-lead/route.ts` and `.../[id]/vsme/route.ts` to qlim8-app's
`/api/public/whitepaper-lead[/<id>/vsme]`, and reports GA4 `generate_lead` with
`lead_topic: "whitepaper"` (`trackWhitepaperLead`, statistics consent). Details:
`docs/en/marketing/slide-in.md` (Danish: `docs/da/marketing/slide-in.md`).

**Cookieless analytics** (`/admin` → Analyse → Hjemmeside in qlim8-app). Next
to GA4, which needs consent, the site reports pageviews and a few interactions
to its own `/api/site-events` with `trackSiteEvent()` (`src/lib/siteEvents.ts`):
no cookie, no browser storage, so it runs regardless of the banner. The route
(`app/api/site-events/route.ts`) drops bots, hashes IP and user agent with a
salt kept in memory and replaced daily (`src/lib/siteVisitor.ts`; the IP stops
there) and forwards to qlim8-app's `POST /api/public/site-events` with
`CMS_REVALIDATE_SECRET`. `<SiteAnalytics />` (mounted in `app/layout.tsx`)
sends the pageviews and turns a click inside any `data-site-event="<event>"`
element into that event, which is how the server-rendered closing CTA on
`/demo` is measured. Instrumented: the film on `/demo` (`DemoVideo`), the demo
dialog, `/events/dma` (first, fifth and tenth topic, profile sent), the
slide-in (shown with trigger, steps, minimised, reopened, sent, VSME) and the
call-to-action boxes of blog articles (`article_cta_clicked`: the `cta` block in
`ArticleSections` and the closing box in `src/page-components/article.tsx`). The
event list is `SITE_EVENT_NAMES`, kept in step with qlim8-app's
`shared/siteEvents.ts`, which drops a name it does not know: add it there
first. The source is `?ref=`, then `utm_*`, then the referrer; LinkedIn's apps
send no referrer, so LinkedIn links carry `?ref=linkedin`. Details:
qlim8-app `docs/en/marketing/website-analytics.md`.
