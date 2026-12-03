// The pure parts of the demo dialog (src/components/public/DemoDialog.tsx),
// kept apart so they can be tested without a browser: which link the dialog
// takes over, what a lead id looks like, and what the details step sends.
import { DEMO_HREF, EMPLOYEE_BANDS, type EmployeeBand } from "../content/cta.ts";

/** Dispatched on window by openDemoDialog(); DemoDialog listens for it. */
export const OPEN_DEMO_DIALOG_EVENT = "qlim8:open-demo-dialog";

/** Open the demo dialog from code (a <button>, say). A no-op on the server. */
export function openDemoDialog(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_DEMO_DIALOG_EVENT));
}

/**
 * Is this href a demo CTA: the contact form with the demo topic, on this site?
 * `href` is read the way the browser would (relative to `base`), so a relative
 * link, an absolute link to this origin and a trailing slash all count, and a
 * link to another origin or another page does not. A plain "/kontakt" is a
 * contact link, not a demo CTA.
 */
export function isDemoHref(href: string | null | undefined, base: string): boolean {
  if (!href) return false;
  let url: URL;
  let origin: URL;
  try {
    origin = new URL(base);
    url = new URL(href, origin);
  } catch {
    return false;
  }
  if (url.origin !== origin.origin) return false;
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") : url.pathname;
  const target = new URL(DEMO_HREF, origin);
  return path === target.pathname && url.searchParams.get("emne") === target.searchParams.get("emne");
}

export function isEmployeeBand(value: string): value is EmployeeBand {
  return EMPLOYEE_BANDS.some((b) => b.value === value);
}

/** The id the app gives a saved lead (a UUID), which the details step addresses. */
export function isLeadId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export interface DemoDetailsInput {
  name?: string;
  company?: string;
  phone?: string;
  band?: string;
  jobTitle?: string;
}

export interface DemoDetailsPayload {
  name?: string;
  company?: string;
  phone?: string;
  employees?: EmployeeBand;
  jobTitle?: string;
}

/**
 * The fields of the details step as the app takes them: trimmed, an empty one
 * left out, and the number of employees only when it is one of the bands.
 */
export function detailsPayload(input: DemoDetailsInput): DemoDetailsPayload {
  const out: DemoDetailsPayload = {};
  const name = input.name?.trim();
  const company = input.company?.trim();
  const phone = input.phone?.trim();
  const jobTitle = input.jobTitle?.trim();
  if (name) out.name = name;
  if (company) out.company = company;
  if (phone) out.phone = phone;
  if (input.band && isEmployeeBand(input.band)) out.employees = input.band;
  if (jobTitle) out.jobTitle = jobTitle;
  return out;
}

/** A deliberately loose e-mail check: something@something.tld, no spaces. The app validates for real. */
export function looksLikeEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}
