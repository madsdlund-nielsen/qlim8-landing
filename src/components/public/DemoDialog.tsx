"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { buttonStyles } from "@/components/ds/Button";
import {
  DEMO_BOOKING_EMBED_URL,
  DEMO_BOOKING_URL,
  DEMO_VIDEO_HREF,
  EMPLOYEE_BANDS,
  PHONE_CTA,
  PHONE_DISPLAY,
  type EmployeeBand,
} from "@/content/cta";
import {
  OPEN_DEMO_DIALOG_EVENT,
  detailsPayload,
  isDemoHref,
  isEmployeeBand,
  isLeadId,
  looksLikeEmail,
} from "@/lib/demoDialog";
import { resolveSignupSource, trackContactRequest } from "@/lib/tracking";
import { trackSiteEvent } from "@/lib/siteEvents";

// The demo dialog, mounted once in app/layout.tsx. Every "Book demo" on the
// site is a plain link to DEMO_HREF (/kontakt?emne=demo), in bundled and in
// CMS-published copy alike. A click on one is caught here, at the document and
// before the framework sees it, and opens this dialog instead of leaving the
// page. Without JavaScript the link still leads to the contact form.
//
// Step 1: the e-mail alone, saved as a lead at once (POST /api/contact), so a
// visitor who never finishes is still a lead. Step 2: the booking calendar
// (DEMO_BOOKING_EMBED_URL, framed; nginx.conf allows the frame), with the
// short link under it as the way out when the frame does not load. Step 3:
// name, company and phone. Step 4: number of employees and job title, sent to
// the lead (POST /api/contact/<id>/details); closing the dialog on this step
// sends what is filled in. Step 5: thanks, and the film as an extra. The
// details are best effort: the booking is what matters, so a failed request
// never blocks the visitor.

type Step = 1 | 2 | 3 | 4 | 5;
type Errors = { email?: string; name?: string; company?: string; band?: string };

const GENERIC_ERROR = `Noget gik galt. Prøv igen, eller ring på ${PHONE_DISPLAY}.`;

const INPUT =
  "w-full min-h-12 px-4 py-3 rounded-md border border-border-strong bg-card text-body text-foreground placeholder:text-muted-foreground aria-[invalid=true]:border-destructive";

export function DemoDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>(1);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [band, setBand] = useState<EmployeeBand | "">("");
  const [jobTitle, setJobTitle] = useState("");
  // The id the app gave the lead on step 1; the details are sent to it.
  const [leadId, setLeadId] = useState<string | null>(null);
  // Honeypot, like the contact form's: hidden from people, filled in by bots.
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [sendError, setSendError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const opener = useRef<HTMLElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const stepChanged = useRef(false);
  // True once the details have been sent (by "Send" or by closing on step 4),
  // so closing and reopening the dialog does not send them twice.
  const detailsSent = useRef(false);

  const show = useCallback((from: HTMLElement | null) => {
    opener.current = from ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setOpen(true);
    trackSiteEvent("demo_dialog_opened");
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return;
      if (!isDemoHref(anchor.getAttribute("href"), window.location.origin)) return;
      e.preventDefault();
      e.stopPropagation();
      show(anchor);
    };
    const onOpen = () => show(null);
    document.addEventListener("click", onClick, true);
    window.addEventListener(OPEN_DEMO_DIALOG_EVENT, onOpen);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener(OPEN_DEMO_DIALOG_EVENT, onOpen);
    };
  }, [show]);

  // After a step change the heading takes focus, so a keyboard or screen-reader
  // user lands on the new step instead of on a button that is gone.
  useEffect(() => {
    if (!stepChanged.current) return;
    stepChanged.current = false;
    titleRef.current?.focus();
  }, [step]);

  const goTo = (next: Step) => {
    stepChanged.current = true;
    setStep(next);
  };

  const reset = () => {
    setStep(1);
    setEmail("");
    setName("");
    setCompany("");
    setPhone("");
    setBand("");
    setJobTitle("");
    setLeadId(null);
    setWebsite("");
    detailsSent.current = false;
  };

  // Adds what was filled in to the lead. The same-origin proxy
  // (app/api/contact/[id]/details/route.ts) forwards to qlim8-app. keepalive
  // lets the request finish even when the page is left or the dialog closes.
  const postDetails = (id: string) =>
    fetch(`/api/contact/${encodeURIComponent(id)}/details`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({ email: email.trim(), ...detailsPayload({ name, company, phone, band, jobTitle }) }),
    });

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      // Closed on the last question: what was filled in is not lost.
      if (step === 4 && leadId && !detailsSent.current) {
        detailsSent.current = true;
        postDetails(leadId).catch(() => {});
      }
      // Closed after the visit is complete: the next opening starts afresh.
      if (step === 5) reset();
      setErrors({});
      setSendError(null);
    }
  };

  const submitEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (!email.trim()) next.email = "Skriv din e-mail.";
    else if (!looksLikeEmail(email)) next.email = "E-mailen ser ikke helt rigtig ud. Tjek den og prøv igen.";
    setErrors(next);
    if (next.email) {
      document.getElementById("demo-email")?.focus();
      return;
    }
    setSendError(null);
    setLoading(true);
    const source = resolveSignupSource("demo-dialog");
    try {
      // The same-origin proxy (app/api/contact/route.ts) forwards to qlim8-app.
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({ topic: "demo", email: email.trim(), source, website: website || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        trackContactRequest("demo", source);
        trackSiteEvent("demo_requested");
        // An older app answers without an id: the booking still goes on.
        setLeadId(isLeadId(data.id) ? data.id : null);
        detailsSent.current = false;
        goTo(2);
      } else {
        setSendError(typeof data?.message === "string" && data.message ? data.message : GENERIC_ERROR);
      }
    } catch {
      setSendError(GENERIC_ERROR);
    }
    setLoading(false);
  };

  const submitAbout = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (!name.trim()) next.name = "Skriv dit navn.";
    if (!company.trim()) next.company = "Skriv navnet på din virksomhed.";
    setErrors(next);
    if (next.name || next.company) {
      document.getElementById(next.name ? "demo-name" : "demo-company")?.focus();
      return;
    }
    goTo(4);
  };

  const submitCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!band || !isEmployeeBand(band)) {
      setErrors({ band: "Vælg, hvor mange ansatte I er." });
      document.getElementById("demo-band")?.focus();
      return;
    }
    setErrors({});
    if (leadId) {
      setLoading(true);
      try {
        const res = await postDetails(leadId);
        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.success) {
          detailsSent.current = true;
          trackSiteEvent("demo_details_sent", { band });
        }
      } catch {
        // The booking is what matters: a failed request does not hold the visitor back.
      }
      setLoading(false);
    }
    goTo(5);
  };

  const watchFilm = () => {
    handleOpenChange(false);
    reset();
    opener.current = null;
    router.push(DEMO_VIDEO_HREF);
  };

  const errorText = (id: string, message?: string) =>
    message ? (
      <p id={id} className="mt-2 text-body-sm text-destructive">
        {message}
      </p>
    ) : null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className={`max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto ${step === 2 ? "sm:max-w-3xl" : "sm:max-w-md"}`}
        data-testid="demo-dialog"
        onCloseAutoFocus={(e) => {
          // Back to the link that opened the dialog, even where the browser
          // does not focus a link on click.
          const el = opener.current;
          if (el && el.isConnected) {
            e.preventDefault();
            el.focus();
          }
        }}
      >
        <p className="text-trust text-muted-foreground" aria-live="polite" data-testid="demo-step">
          {step === 5 ? "Færdig" : `Trin ${step} af 4`}
        </p>

        {step === 1 && (
          <form onSubmit={submitEmail} noValidate className="grid gap-5" data-testid="demo-step-1">
            <DialogHeader>
              <DialogTitle ref={titleRef} tabIndex={-1} className="outline-none">
                Book en demo på 30 minutter
              </DialogTitle>
              <DialogDescription className="text-body-sm">
                Skriv din e-mail, så vælger du et tidspunkt i vores kalender lige bagefter.
              </DialogDescription>
            </DialogHeader>
            <div>
              <label htmlFor="demo-email" className="mb-2 block text-body-sm font-medium text-foreground">E-mail</label>
              <input
                id="demo-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={errors.email ? "demo-email-error" : undefined}
                className={INPUT}
                placeholder="din@email.dk"
                data-testid="demo-input-email"
              />
              {errorText("demo-email-error", errors.email)}
            </div>
            <div aria-hidden="true" className="absolute left-[-10000px] top-auto h-px w-px overflow-hidden">
              <label htmlFor="demo-website">Lad dette felt være tomt</label>
              <input id="demo-website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>
            {sendError && (
              <p className="rounded-md border border-destructive bg-card p-3 text-body-sm text-destructive" role="alert" data-testid="demo-error">
                {sendError}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className={`${buttonStyles({ variant: "primary", full: true })} disabled:cursor-not-allowed disabled:opacity-50`}
              data-testid="demo-next"
            >
              {loading ? "Sender..." : "Vælg tidspunkt"}
            </button>
            <p className="text-trust text-muted-foreground">
              Vi bruger kun dine oplysninger til at kontakte dig om demoen. Læs mere i vores{" "}
              <a href="/privatlivspolitik" className="text-primary underline underline-offset-2 hover:no-underline">
                privatlivspolitik
              </a>
              .
            </p>
          </form>
        )}

        {step === 2 && (
          <div className="grid gap-4" data-testid="demo-step-2">
            <DialogHeader>
              <DialogTitle ref={titleRef} tabIndex={-1} className="outline-none">
                Vælg et tidspunkt
              </DialogTitle>
              <DialogDescription className="text-body-sm">
                Find et tidspunkt, der passer dig. Googles formular spørger om dit navn og din e-mail igen.
              </DialogDescription>
            </DialogHeader>
            <iframe
              src={DEMO_BOOKING_EMBED_URL}
              title="Vælg et tidspunkt til demoen"
              loading="lazy"
              className="h-[min(55dvh,640px)] w-full sm:h-[min(62dvh,640px)] rounded-lg border border-border"
              data-testid="demo-calendar"
            />
            <p className="text-body-sm text-foreground">
              <a
                href={DEMO_BOOKING_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline underline-offset-2 hover:no-underline"
                data-testid="demo-booking-link"
              >
                Åbn kalenderen i en ny fane
              </a>
            </p>
            <button
              type="button"
              onClick={() => goTo(3)}
              className={buttonStyles({ variant: "primary", full: true })}
              data-testid="demo-continue"
            >
              Fortsæt
            </button>
          </div>
        )}

        {step === 3 && (
          <form onSubmit={submitAbout} noValidate className="grid gap-5" data-testid="demo-step-3">
            <DialogHeader>
              <DialogTitle ref={titleRef} tabIndex={-1} className="outline-none">
                Om dig
              </DialogTitle>
              <DialogDescription className="text-body-sm">
                Du booker som <span className="font-semibold text-foreground" data-testid="demo-email-readonly">{email.trim()}</span>. Fortæl os, hvem vi skal tale med.
              </DialogDescription>
            </DialogHeader>
            <div>
              <label htmlFor="demo-name" className="mb-2 block text-body-sm font-medium text-foreground">Navn</label>
              <input
                id="demo-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? "demo-name-error" : undefined}
                className={INPUT}
                placeholder="Dit fulde navn"
                data-testid="demo-input-name"
              />
              {errorText("demo-name-error", errors.name)}
            </div>
            <div>
              <label htmlFor="demo-company" className="mb-2 block text-body-sm font-medium text-foreground">Virksomhed</label>
              <input
                id="demo-company"
                type="text"
                autoComplete="organization"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                aria-invalid={errors.company ? true : undefined}
                aria-describedby={errors.company ? "demo-company-error" : undefined}
                className={INPUT}
                placeholder="Virksomhedens navn"
                data-testid="demo-input-company"
              />
              {errorText("demo-company-error", errors.company)}
            </div>
            <div>
              <label htmlFor="demo-phone" className="mb-2 block text-body-sm font-medium text-foreground">Telefon (valgfri)</label>
              <input
                id="demo-phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={INPUT}
                data-testid="demo-input-phone"
              />
            </div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={() => {
                  setErrors({});
                  goTo(2);
                }}
                className={buttonStyles({ variant: "outline" })}
                data-testid="demo-back"
              >
                Tilbage
              </button>
              <button type="submit" className={buttonStyles({ variant: "primary" })} data-testid="demo-next-about">
                Næste
              </button>
            </div>
          </form>
        )}

        {step === 4 && (
          <form onSubmit={submitCompany} noValidate className="grid gap-5" data-testid="demo-step-4">
            <DialogHeader>
              <DialogTitle ref={titleRef} tabIndex={-1} className="outline-none">
                Om virksomheden
              </DialogTitle>
              <DialogDescription className="text-body-sm">
                Så kan vi tilpasse demoen til jer, før vi ses.
              </DialogDescription>
            </DialogHeader>
            <div>
              <label htmlFor="demo-band" className="mb-2 block text-body-sm font-medium text-foreground">Antal ansatte</label>
              <select
                id="demo-band"
                value={band}
                onChange={(e) => {
                  setBand(isEmployeeBand(e.target.value) ? e.target.value : "");
                  setErrors({});
                }}
                aria-invalid={errors.band ? true : undefined}
                aria-describedby={errors.band ? "demo-band-error" : undefined}
                className={INPUT}
                data-testid="demo-input-band"
              >
                <option value="">Vælg</option>
                {EMPLOYEE_BANDS.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
              {errorText("demo-band-error", errors.band)}
            </div>
            <div>
              <label htmlFor="demo-job-title" className="mb-2 block text-body-sm font-medium text-foreground">Stillingsbetegnelse (valgfri)</label>
              <input
                id="demo-job-title"
                type="text"
                autoComplete="organization-title"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                className={INPUT}
                data-testid="demo-input-job-title"
              />
            </div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={() => {
                  setErrors({});
                  goTo(3);
                }}
                className={buttonStyles({ variant: "outline" })}
                data-testid="demo-back"
              >
                Tilbage
              </button>
              <button
                type="submit"
                disabled={loading}
                className={`${buttonStyles({ variant: "primary" })} disabled:cursor-not-allowed disabled:opacity-50`}
                data-testid="demo-submit"
              >
                {loading ? "Sender..." : "Send"}
              </button>
            </div>
          </form>
        )}

        {step === 5 && (
          <div className="grid gap-5" data-testid="demo-step-5">
            <DialogHeader>
              <DialogTitle ref={titleRef} tabIndex={-1} className="outline-none">
                Tak, vi ses til demoen
              </DialogTitle>
              <DialogDescription className="text-body-sm">
                Har du valgt et tidspunkt, får du en kalenderinvitation fra Google på din e-mail.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-3 rounded-lg bg-band p-4">
              <p className="text-body-sm text-foreground">Vil du se platformen allerede nu?</p>
              <button type="button" onClick={watchFilm} className={buttonStyles({ variant: "outline" })} data-testid="demo-watch-film">
                Se filmen
              </button>
            </div>
            <p className="text-body-sm text-foreground">
              Hellere tale sammen nu? <a href={PHONE_CTA.href} className="font-semibold text-primary underline underline-offset-2 hover:no-underline">{PHONE_CTA.label}</a>
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
