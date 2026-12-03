import { test } from "node:test";
import assert from "node:assert/strict";
import { detailsPayload, isDemoHref, isEmployeeBand, isLeadId, looksLikeEmail } from "./demoDialog.ts";
import { DEMO_BOOKING_EMBED_URL, DEMO_BOOKING_URL, DEMO_HREF, EMPLOYEE_BANDS } from "../content/cta.ts";

const BASE = "https://qlim8.com/produkt/rapportering";

test("isDemoHref: the demo CTA in every spelling a link can have", () => {
  assert.ok(isDemoHref(DEMO_HREF, BASE));
  assert.ok(isDemoHref("/kontakt?emne=demo", BASE));
  assert.ok(isDemoHref("/kontakt/?emne=demo", BASE));
  assert.ok(isDemoHref("https://qlim8.com/kontakt?emne=demo", BASE));
  assert.ok(isDemoHref("/kontakt?ref=linkedin&emne=demo", BASE));
  assert.ok(isDemoHref("/kontakt?emne=demo#form", BASE));
  assert.ok(isDemoHref("kontakt?emne=demo", "https://qlim8.com/"));
});

test("isDemoHref: contact links, other pages and other origins are left alone", () => {
  assert.ok(!isDemoHref("/kontakt", BASE));
  assert.ok(!isDemoHref("/kontakt?emne=question", BASE));
  assert.ok(!isDemoHref("/kontakt?emne=demo2", BASE));
  assert.ok(!isDemoHref("/kontakt/andet?emne=demo", BASE));
  assert.ok(!isDemoHref("/demo", BASE));
  assert.ok(!isDemoHref("/priser", BASE));
  assert.ok(!isDemoHref("https://app.qlim8.com/kontakt?emne=demo", BASE));
  assert.ok(!isDemoHref("https://evil.example/kontakt?emne=demo", BASE));
  assert.ok(!isDemoHref("mailto:kontakt@qlim8.com", BASE));
  assert.ok(!isDemoHref("tel:+4593901384", BASE));
  assert.ok(!isDemoHref("", BASE));
  assert.ok(!isDemoHref(null, BASE));
  assert.ok(!isDemoHref("/kontakt?emne=demo", "not a url"));
});

test("the bands are the slide-in's four", () => {
  assert.deepEqual(EMPLOYEE_BANDS.map((b) => b.value), ["1-9", "10-49", "50-249", "250+"]);
  assert.ok(isEmployeeBand("250+"));
  assert.ok(!isEmployeeBand("5"));
});

test("isLeadId accepts a UUID in either case and nothing else", () => {
  assert.ok(isLeadId("3f2b8c1e-5d4a-4e7b-9a10-0c6d2f8e1b34"));
  assert.ok(isLeadId("3F2B8C1E-5D4A-4E7B-9A10-0C6D2F8E1B34"));
  assert.ok(!isLeadId("3f2b8c1e5d4a4e7b9a100c6d2f8e1b34"));
  assert.ok(!isLeadId("3f2b8c1e-5d4a-4e7b-9a10-0c6d2f8e1b3"));
  assert.ok(!isLeadId("3f2b8c1e-5d4a-4e7b-9a10-0c6d2f8e1b34/../x"));
  assert.ok(!isLeadId("3f2b8c1e-5d4a-4e7b-9a10-0c6d2f8e1b34\n"));
  assert.ok(!isLeadId("12"));
  assert.ok(!isLeadId(""));
  assert.ok(!isLeadId(undefined));
  assert.ok(!isLeadId(null));
  assert.ok(!isLeadId(42));
});

test("detailsPayload trims, leaves empty fields out and drops an unknown band", () => {
  assert.deepEqual(
    detailsPayload({ name: "  Mads Nielsen ", company: " qlim8 ", phone: " +45 12 34 56 78 ", band: "10-49", jobTitle: " Stifter " }),
    { name: "Mads Nielsen", company: "qlim8", phone: "+45 12 34 56 78", employees: "10-49", jobTitle: "Stifter" },
  );
  assert.deepEqual(detailsPayload({ name: "Mads", company: "qlim8", phone: "  ", band: "250+", jobTitle: "" }), {
    name: "Mads",
    company: "qlim8",
    employees: "250+",
  });
  assert.deepEqual(detailsPayload({ name: "Mads", company: "qlim8", band: "5" }), { name: "Mads", company: "qlim8" });
  assert.deepEqual(detailsPayload({ band: "" }), {});
  assert.deepEqual(detailsPayload({}), {});
});

test("the booking addresses are https, and the embed is Google's appointment page in its frameable form", () => {
  const link = new URL(DEMO_BOOKING_URL);
  assert.equal(link.protocol, "https:");
  const embed = new URL(DEMO_BOOKING_EMBED_URL);
  assert.equal(embed.protocol, "https:");
  // nginx.conf allows frame-src for exactly this origin.
  assert.equal(embed.host, "calendar.google.com");
  assert.equal(embed.searchParams.get("gv"), "true");
});

test("looksLikeEmail", () => {
  assert.ok(looksLikeEmail("kontakt@qlim8.com"));
  assert.ok(!looksLikeEmail("mads@"));
  assert.ok(!looksLikeEmail("mads@x"));
  assert.ok(!looksLikeEmail("mads viridis@x.dk"));
});
