---
name: qlim8-priser-og-signup
description: Brug når du ændrer eller skriver noget om priser, pakker, signup-links eller købsknapper på qlim8.com, også når det kun er tekst, der nævner en pris, en prøveperiode eller en pakke (Gratis, Basis, Udvidet, Komplet, Koncern, Revisor, Konsulent). Gælder /priser, forsidens pakketeaser, pristegn ({pris:...} i [[ ]]), signup-links og CTA-knapper (cta.ts, resolveCta), packages.ts og packageView.ts, offers i JSON-LD, public-packages-fixtures, fejl fra check-sales-led.mjs og den juridiske teksts pakkevilkår.
---

# Priser, pakker og signup

The rules for prices, packages and signup on qlim8.com. "Book demo", the contact
form, the whitepaper slide-in and the cookieless analytics are in the skill
`qlim8-leads-og-maaling`, which also names `src/content/cta.ts` as the single
source for the CTA links.

## Self-serve: prices and signup come from the app

A company can start on Gratis (free, with no end date), buy Basis or Udvidet by
itself, and talk to us about Koncern; from catalog version 4 (November 2026) it
buys Komplet by itself too, by card or by a self-serve invoice, with a second
"Book demo" button beside the buy button, and no package has a trial. Until the
app publishes version 4 Komplet is still sold after a conversation. Auditors and
consultants have free packages of their own (Revisor, Konsulent). All of that is
data in qlim8-app (Admin → Pakker), and this site only shows it.

**Copy must read true before and after the catalog switch.** The site deploys
before the catalog is published (and the catalog can be rolled back), so copy
never names which packages are bought by themselves: it says "de pakker, der har
en Køb-knap" and "de pakker, vi aftaler efter en samtale", which is true whichever
way the catalog stands. What changes by itself is the buttons and the lines from
the API: `paymentLine` ("Betal med kort eller mod faktura", only on a buy package
whose `paymentMethods` lists invoice) and `secondaryCta` (Book demo, only on a buy
package with `demoAlongside`), both in `src/lib/packageView.ts` and shown on
`/priser`, the homepage teaser and the `.md` twin. An API that predates the two
fields (or a catalog that does not set them) shows neither.

The package display names are Gratis, Basis, Udvidet, Komplet and Koncern
(until October 2026: Free, Starter, Premium, Business, Enterprise). The package
**keys** did not change and are what code, tokens and URLs use: `free`,
`starter`, `premium`, `business`, `enterprise` (`{pris:starter}`,
`/signup?package=starter`). Write the bare name where it reads as a name
("Alt i Udvidet"), and "Gratis-pakken" / "Basis-abonnementet" where it would read
as an adjective ("Gratis er gratis") or be mistaken for the VSME module ("VSME
Basis" is EFRAG's term and stays).

`src/lib/packages.ts` reads the app's `GET /api/public/packages` (ISR, tag
`packages`; a publish in the app revalidates `/priser` and `/`), and
`src/lib/packageView.ts` decides everything shown from it:

- `/priser` groups the packages (`src/components/public/PackageGroups.tsx`):
  start for free, buy it yourself, talk to us. Prices are quoted per month,
  billed yearly, ex. VAT, and only where the catalog shows them; the buttons
  go to the app's `/signup?package=` URL the API names, or to Book demo. The
  buttons above and below the groups lead with "Kom gratis i gang" to the
  free package's signup URL (`freeStartHref`), fixed in the component, not
  CMS-editable.
- The homepage teaser shows the company packages with their prices and
  buttons from the API; a curated plan in the page copy with the same package
  `key` (`pricingTeaser.plans[].key`; a plan published in /admin has none, which
  `copyMerge` allows for `key` alone, and is then matched on its name,
  `curatedPlanFor`) keeps its badge, tagline and list. The hero, steps and closing buttons lead
  with "Kom gratis i gang" (to `/priser`).
- The header (a client component) gets "Kom gratis i gang" from a boolean the
  root layout reads on the server (`src/components/public/SelfServeContext.tsx`).
- `#software` carries one `Offer` per public yearly price, on the homepage and
  `/priser` alike (`offersFromPackages`).
- The page metadata of `/` and `/priser`, `/llms.txt` and the `.md` twins of
  both pages follow the same switch.

**The switch is the app's catalog.** While it sells nothing by itself (catalog
version 1, or the API cannot be reached) every one of those falls back to the
sales-led site: no price, every main button books a demo. That is also the
emergency stop: publishing a version with Gratis, Basis, Udvidet and Komplet as
sales-led in the app turns this site back within the ISR window. What switches
is the buttons (`resolveCta`), the trust and micro lines (`SALES_LED_TRUST`,
`SALES_LED_MICRO`), the price tokens (a sentence with a price is dropped, see
below), the metadata and `llms.txt`. The prose in `src/content/**` does not
switch and speaks of starting for free; after an emergency stop that lasts,
change it here and in `/admin`.

### What copy may not say

A package price is never typed in copy: it goes stale the day the catalog
changes. (A price may still be *said*, through the price token below.)
`scripts/check-sales-led.mjs` (rules in `scripts/lib/salesLed.mjs`,
tested in `scripts/lib/salesLed.test.mjs` under `npm test`) fails
`npm run lint` on:

- a figure a qlim8 package has been sold or is sold at, and entry-price
  phrasing ("fra N kr", "% rabat");
- a hard-coded signup link (`?tab=register`, or `app.qlim8.com/signup`
  anywhere but `cta.ts`; the API names the signup URLs) or a checkout call;
- a trial or intro-offer claim ("prøveperiode", "prøv gratis", "gratis prøve",
  "de første N dage med alt fra", "opgrader til X inden for det første år").
  This wording comes only from the packages API: `trialDays`, `introBoost` and
  `upgradeOffer` are turned into the card lines by `trialLine`, `introBoostLine`
  and `upgradeOfferLine` in `src/lib/packageView.ts`, which is the single file
  the rule exempts (`allowedIn` in `scripts/lib/salesLed.mjs`, tested in
  `salesLed.test.mjs`). Copy in `src/content` and CMS fields still may not say
  it, so an offer the app does not give cannot be promised, and a field absent
  from the API (or a sales-led catalog) renders no line.

It covers `src/content`, `src/page-components`, `src/components`, `src/lib`
and `app`. The rules are deliberately narrow: money that is not a qlim8
package (a consultant's fee, an example invoice) is fine, and so are "Opret
en gratis konto", "Kom gratis i gang" and "kreditkort", which the sales-led
rules used to forbid. The legal documents are exempt, since contract wording
is changed with whoever drafted it; `src/content/copy/legal.ts` §3.3 still
provides for a 14-day trial (and for Komplet agreed after a dialogue), which is
the owner's to change: terms 2.3, which drop the trial and describe Komplet
bought by card or invoice, are a draft in `docs/da/legal/` (English twin in
`docs/en/legal/`, not served) until the owner and a lawyer approve it, and
only then are copied into `legal.ts`. The pricing FAQ's cancellation answer
(Komplet and Koncern: three months' notice) waits for that sign-off as well.

**The price token (owner's decision, October 2026): prices may appear in copy,
but the figure is never typed.** A sentence that names a package price is
wrapped in `[[ ... ]]` and holds `{pris:<packageKey>}` (the monthly amount,
"795 kr." style) or `{pris:<packageKey>:aar}` (the yearly amount, "9.540 kr."),
with Danish formatting (thousands with ".", then "kr."). `src/lib/priceTokens.ts`
(`applyPriceTokens`, run by `resolvePageCopy` in `src/lib/pageCopy.ts`, so on
every rendered page, every `.md` twin and every CMS override) fills each token
from the packages API and strips the markers. Blog articles, bundled and CMS
alike, are resolved the same way (`applyPriceTokensToArticle`, in `resolveArticle`
in `app/blog/[slug]/page.tsx` and in the `.md` twin): a section emptied by a
removed segment is dropped, and a segment in a `richtext` block must stay inside
one element (`<p>`, `<td>`, `<li>`). Keep tokens out of an article's `description`
and `title` in practice: the blog index, `/llms.txt` and the sitemap read those
unresolved. **If any token inside a `[[ ]]`
segment cannot be resolved** (catalog v1, API down, a package with no public
price, the free and advisor packages, an unknown key) **the whole segment is
removed**, so write the sentence to read with and without it:

```
Det er enkelt at starte. [[Basis koster {pris:starter} om måneden, betalt årligt.]] Gratis-pakken har ingen udløbsdato.
```

`scripts/lib/salesLed.mjs` allows a token inside `[[ ]]` and fails a token
outside it, a malformed token, an unbalanced `[[ ]]` and an unknown package key
(validated against `scripts/fixtures/public-packages.v4.json`, the newest fixture, so a package added
to the catalog is added to that fixture first). A hand-typed figure stays an
error everywhere, inside `[[ ]]` too. A string in an array that is only a removed
sentence is dropped, and so is an object whose field was.

Copy also does not say which package holds a feature ("fra Udvidet"): what is in
a package changes with the catalog, and `/priser` shows it from the API. This is
a rule from the fact base, not a guard.

While the catalog sells nothing by itself, buttons that lead to `/priser` become
Book demo (`resolveCta` in `src/lib/packageView.ts`) and the trust and micro
lines under a main button become `SALES_LED_TRUST` (`src/content/cta.ts`),
because "Ingen kreditkort" and "Ingen binding" are true of Gratis only.
"Opret gratis rådgiver-konto" links to `/priser#raadgivere`, an anchor on the
first advisor package.

Structured data is guarded separately: `check-schema.mjs` fails on any
`offers` or price in the pages as bundled, and holds the offers the API would
give `#software` (one per public yearly company price, ex. VAT, none under
catalog v1) to `scripts/fixtures/public-packages.*.json`, which are the app's
own API answers for catalog v1, v2, v3 and v4. Regenerate **v4**, the current one,
from qlim8-app's
`buildPublicPackages("da", indexCatalog(buildCatalogV4(buildCatalogV3(buildLineupV2(ids), ids3)), 4))`
(`server/services/catalogV4.ts`, `catalogV3.ts` and `packageLineups.ts`; they import
`server/db`, so run it with a dummy `DATABASE_URL`; `ids` and `ids3` are placeholder
Stripe price and product ids, which never appear in the answer) when its shape, the
lineup, or a capability's status or label changes. Run against the app commit the
committed file came from, it reproduces the file byte for byte, so the diff is only
what changed. v4 adds `paymentMethods` and `demoAlongside` to every package and sells
Komplet by itself, takes the Udvidet trial away and is otherwise v3. v3 adds
`highlightItems` and `comparison.sections`, which carry the capabilities the
app has not built marked `planned`; the page shows them as "Planlagt". **v1, v2 and
v3 are not regenerated**: they are older answers, kept as they were to prove the
site still reads an API without `highlightItems`, `paymentMethods` and
`demoAlongside`, and today's builders no longer reproduce them (v3 differs from
what the app builds now in the VSME labels, which the app renamed to "VS ...", and
in the two new fields). Nothing here compares a fixture with the app; each is only
an input to a test or to `check-schema.mjs`.

CMS-published copy is held to the same rules by `npm run test:contract`
(`scripts/check-cms-copy.mjs`, legal page keys exempt), because the lint cannot
see it. Publishing catalog v2 in the app rewrites the copy that was published
while qlim8 was sales-led (`server/services/selfServeCmsEdits.ts` in
qlim8-app, also run by its `deploy.sh`); a new failure is fixed in `/admin`.
