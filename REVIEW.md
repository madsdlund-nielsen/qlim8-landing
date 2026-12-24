# Review guide: qlim8-landing

A finding matters when a visitor or a crawler is misled or a lead is lost:

- Copy promises something the product or the package catalog does not give.
- A package price, a trial or a signup link is typed instead of coming from the app's packages API.
- A URL is dead, or a retired page has no 301.
- Content is missing from the server-rendered HTML.
- Visitor data goes further than the consent given, or reaches a log or a third party.

When X changes, check Y:

- `src/lib/packageView.ts`: `/priser`, the homepage teaser, `src/lib/markdown.ts` (the `.md` twins) and `app/llms.txt/route.ts`, both with a selling catalog and with the API down.
- Copy in `src/content/**`: a published CMS override may win, so the live page may not change (`src/lib/copyMerge.ts`).
- A new static page in `app/`: `STATIC_ROUTES` in `app/sitemap.ts` is kept by hand.
- An embed or external script: the CSP in `nginx.conf`, which the app and its tests never see.
- `SITE_EVENT_NAMES` in `src/lib/siteEvents.ts`: qlim8-app's `shared/siteEvents.ts` must know the name first, or the event is dropped.
- Browser storage or `gtag`: `currentConsent()` guards it (statistics for GA4, marketing for Ads and the slide-in's localStorage), and the cookie declaration in `src/content/copy/legal.ts` still tells the truth.
- `app/api/**` proxies: validated input, and no IP, e-mail or phone number in a log.

How to report:

- Every finding cites file and line, and says what the visitor sees. Mark it verified or inferred.
- If a bug is one of several, name the pattern and list the places once.
- Skip lockfiles, `src/generated/`, `docs/diagrams/svg|png|excalidraw`, and what `npm run lint` already checks.
- At most five nits.
