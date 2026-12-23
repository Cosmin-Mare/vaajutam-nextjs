"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import {
  MobileSignaturePad,
  type MobileSignaturePadHandle,
} from "@/components/cum-pot-ajuta/MobileSignaturePad";
import { adClickQuery, markConversionPending } from "@/lib/ads";
import { cnpFieldStatus, normalizeCnp } from "@/lib/cnp";
import { FORM230_CAMPAIGN } from "@/lib/form230-config";
import { keepForm230Pdf } from "@/lib/form230-pdf-handoff";
import { useHydrated } from "@/lib/use-hydrated";

/** The server's rule too: a name or a place has at least one Latin letter. */
const HAS_LETTER = ".*\\p{Script=Latin}.*";

type Props = {
  variant?: "embedded" | "standalone";
};

export function CumPotAjutaForm({ variant = "embedded" }: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const padRef = useRef<MobileSignaturePadHandle | null>(null);
  const [nume, setNume] = useState("");
  const [prenume, setPrenume] = useState("");
  const [cnp, setCnp] = useState("");
  const [cnpDuplicate, setCnpDuplicate] = useState(false);
  const [semnaturaInvalida, setSemnaturaInvalida] = useState(false);
  const [gdprInvalid, setGdprInvalid] = useState(false);
  /** Send was pressed with something missing: from then on the missing parts are marked. */
  const [incomplete, setIncomplete] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const cnpStatus = cnpFieldStatus(cnp);
  const cnpOk = cnpStatus === "valid" && !cnpDuplicate;
  const cnpTooShort = incomplete && cnpStatus === "incomplete";

  return (
    <section id="formular-230" className={variant === "standalone" ? "formular-230-standalone" : ""}>
      <div className="help-form-card">
        {variant === "embedded" ? (
          <>
            <h2 className="projects-title">Formularul 230</h2>
            <p className="help-form-lead">
              Redirecționezi până la 3,5% din impozit către asociație și nu plătești nimic în plus.
              Completezi datele, semnezi și trimiți.
            </p>
          </>
        ) : (
          <h2 className="visually-hidden">Completează formularul</h2>
        )}
        <p className="help-form-lead">
          Poți semna dacă ai avut salariu în {FORM230_CAMPAIGN.incomeYear}. Din pensie nu se mai
          poate redirecționa.
        </p>
        <ol className="help-form-steps">
          <li>1. Datele tale</li>
          <li>2. Semnătura</li>
          <li>3. Trimite</li>
        </ol>
        <form
          className={"row needs-validation" + (incomplete ? " was-validated" : "")}
          onSubmit={async (e) => {
            e.preventDefault();
            setSubmitError(null);
            const form = e.currentTarget;
            const pad = padRef.current;
            const signed = Boolean(pad && !pad.isEmpty());
            setSemnaturaInvalida(!signed);
            setGdprInvalid(!(form.elements.namedItem("gdpr") as HTMLInputElement).checked);
            // Everything missing is marked at once and the page goes to the first of them: on a phone
            // they are above the button, off the screen.
            const missing = [...form.querySelectorAll<HTMLElement>("input, .signature-wrap")].find((el) =>
              el instanceof HTMLInputElement
                ? !el.validity.valid || (el.id === "cnp" && !cnpOk)
                : !signed
            );
            if (missing || !pad) {
              setIncomplete(true);
              missing?.scrollIntoView({ block: "center" });
              missing?.focus({ preventScroll: true });
              return;
            }
            const dataUrl = pad.toDataURL();
            setSubmitting(true);
            // Fetched while the form is on its way, so that it opens as soon as the form is saved.
            router.prefetch("/230/multumim").catch(() => {});
            const fd = new FormData(form);
            fd.set("cnp", normalizeCnp(cnp));
            fd.set("signature", dataUrl);
            fd.set("source", variant === "standalone" ? "230" : "web");
            try {
              const res = await fetch("/api/cum-pot-ajuta", { method: "POST", body: fd });
              const j = (await res.json()) as {
                saved?: boolean;
                error?: string;
                pdfBase64?: string;
              };
              if (!res.ok || !j.saved) {
                if (j.error === "cnp") setCnpDuplicate(false);
                if (j.error === "duplicate") setCnpDuplicate(true);
                if (j.error === "semnatura") {
                  pad.clear();
                  setSemnaturaInvalida(true);
                }
                if (j.error === "gdpr") setGdprInvalid(true);
                setSubmitError(
                  j.error === "duplicate"
                    ? "Ai mai trimis deja Formularul 230 pentru acest an fiscal, cu același CNP."
                    : j.error === "cnp"
                      ? "CNP-ul nu este valid."
                      : "Nu am putut trimite formularul. Verifică datele și încearcă din nou."
                );
                setSubmitting(false);
                return;
              }
              if (j.pdfBase64) keepForm230Pdf(j.pdfBase64);
              markConversionPending("form230_submit");
              // Not awaited: the form is saved, so a navigation problem must not read as a failed
              // submit. The button stays disabled until the thank-you page replaces the form.
              void router.push(`/230/multumim${adClickQuery()}`);
            } catch {
              setSubmitError(
                "Nu am putut trimite formularul. Verifică conexiunea la internet și încearcă din nou."
              );
              setSubmitting(false);
            }
          }}
          noValidate
        >
          <div className="col-12 col-sm-6 pb-2">
            <label htmlFor="nume" className="form-label">
              Nume(*)
            </label>
            <input
              type="text"
              className="form-control"
              id="nume"
              name="nume"
              required
              pattern={HAS_LETTER}
              value={nume}
              onChange={(e) => setNume(e.target.value)}
              autoComplete="family-name"
            />
            <div className="invalid-feedback">Completează câmpul cu numele tău.</div>
          </div>
          <div className="col-12 col-sm-6 pb-2">
            <label htmlFor="prenume" className="form-label">
              Prenume(*)
            </label>
            <input
              type="text"
              className="form-control"
              id="prenume"
              name="prenume"
              required
              pattern={HAS_LETTER}
              value={prenume}
              onChange={(e) => setPrenume(e.target.value)}
              autoComplete="given-name"
            />
            <div className="invalid-feedback">Completează câmpul cu prenumele tău.</div>
          </div>
          <div className="col-12 col-sm-6 pb-2 has-validation">
            <label htmlFor="cnp" className="form-label">
              CNP(*)
            </label>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              className={
                "form-control" +
                (cnpOk ? " is-valid" : "") +
                (cnpStatus === "invalid" || cnpDuplicate || cnpTooShort ? " is-invalid" : "")
              }
              id="cnp"
              name="cnp"
              required
              maxLength={13}
              value={cnp}
              onChange={(e) => {
                setCnp(normalizeCnp(e.target.value));
                setCnpDuplicate(false);
              }}
              onBlur={async () => {
                if (cnpFieldStatus(cnp) !== "valid") return;
                try {
                  const res = await fetch("/api/form230/check-cnp", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ cnp: normalizeCnp(cnp) }),
                  });
                  const j = (await res.json()) as { duplicate?: boolean };
                  setCnpDuplicate(Boolean(j.duplicate));
                } catch {
                  /* submit will re-check */
                }
              }}
            />
            {cnpStatus === "empty" ? (
              <div className="invalid-feedback">Completează câmpul cu CNP-ul tău.</div>
            ) : null}
            {cnpStatus === "incomplete" ? (
              <div className={cnpTooShort ? "invalid-feedback d-block" : "cnp-live-hint"}>
                CNP-ul are 13 cifre.
              </div>
            ) : null}
            {cnpStatus === "invalid" ? (
              <div className="invalid-feedback d-block">CNP-ul nu este valid.</div>
            ) : null}
            {cnpDuplicate ? (
              <div className="invalid-feedback d-block">
                Există deja un formular 230 cu acest CNP pentru anul fiscal curent.
              </div>
            ) : null}
            {cnpOk ? (
              <div className="valid-feedback d-block">CNP valid.</div>
            ) : null}
          </div>
          <div className="col-sm-6 d-none d-sm-block" aria-hidden="true" />
          <div className="col-12 col-sm-6 pb-2">
            <label htmlFor="localitate" className="form-label">
              Localitate(*)
            </label>
            <input
              type="text"
              className="form-control"
              id="localitate"
              name="localitate"
              required
              pattern={HAS_LETTER}
              autoComplete="address-level2"
            />
            <div className="invalid-feedback">Completează câmpul cu localitatea ta.</div>
          </div>
          <div className="col-12 col-sm-6 pb-2">
            <label htmlFor="judet" className="form-label">
              Județ(*)
            </label>
            <input
              type="text"
              className="form-control"
              id="judet"
              name="judet"
              required
              pattern={HAS_LETTER}
              autoComplete="address-level1"
            />
            <div className="invalid-feedback">Completează câmpul cu județul tău.</div>
          </div>
          <div className="col-12 pb-3">
            <MobileSignaturePad ref={padRef} invalid={semnaturaInvalida} />
          </div>
          <fieldset className="col-12 pb-2 duration-fieldset">
            <legend className="form-label">Perioada de redirecționare(*)</legend>
            <div className="form-check col-12 col-sm-6">
              <input className="form-check-input" type="radio" name="an" id="an" value="1" required />
              <label className="form-check-label" htmlFor="an">
                Vreau să redirecționez timp de 1 an
              </label>
            </div>
            <div className="form-check col-12 col-sm-6">
              <input
                className="form-check-input"
                type="radio"
                name="an"
                id="ani"
                value="2"
                defaultChecked
                required
              />
              <label className="form-check-label" htmlFor="ani">
                Vreau să redirecționez timp de 2 ani
              </label>
            </div>
          </fieldset>
          <div className="col-12 gdpr-block">
            <p className="gdpr-short">
              Folosim datele doar pentru Formularul 230 către ANAF, în favoarea Asociației Vă
              Ajutăm din Dej.{" "}
              {/* In a new tab: leaving this page would lose what was filled in. */}
              <Link href="/230/confidentialitate" target="_blank">
                Informare privind datele personale
              </Link>
            </p>
            <label className={"gdpr-consent" + (gdprInvalid ? " gdpr-consent-invalid" : "")}>
              <input
                type="checkbox"
                id="gdpr"
                name="gdpr"
                required
                onChange={(e) => setGdprInvalid(incomplete && !e.target.checked)}
              />
              <span>
                Am citit informarea și sunt de acord cu prelucrarea datelor pentru Formularul 230
                (*)
              </span>
            </label>
            {gdprInvalid ? (
              <p className="invalid-feedback d-block">
                Acest acord este obligatoriu pentru trimiterea formularului.
              </p>
            ) : null}
          </div>
          <p className="form-required-hint">Câmpurile marcate cu (*) sunt obligatorii.</p>
          {submitError ? (
            <p className="form-submit-error" role="alert">
              {submitError}
            </p>
          ) : null}
          <div className="col-12 pb-2 submit-button-wrapper">
            <button
              type="submit"
              className="btn btn-primary-pink-round submit-button"
              id="save"
              disabled={!hydrated || submitting}
              aria-busy={submitting}
            >
              {submitting ? (
                <>
                  <span className="spinner-border" aria-hidden="true" />
                  Se trimite…
                </>
              ) : (
                "Generează și Trimite"
              )}
            </button>
          </div>
          <p className="submit-status" role="status">
            {submitting ? "Durează câteva secunde. Nu închide pagina." : null}
          </p>
        </form>
      </div>
    </section>
  );
}
