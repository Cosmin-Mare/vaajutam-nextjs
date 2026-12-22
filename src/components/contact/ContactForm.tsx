"use client";

import { useState } from "react";
import { trackConversion } from "@/lib/ads";
import { CONTACT_EMAIL } from "@/lib/site-contact";
import { useHydrated } from "@/lib/use-hydrated";

type Status = "idle" | "submitting" | "success" | "error";

const WEB3FORMS_URL = "https://api.web3forms.com/submit";

function web3formsAccessKey(): string {
  return (process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY ?? "").trim();
}

type Web3FormsResult = { success?: boolean };

const SEND_FAILED = "Mesajul nu a fost trimis. Încearcă din nou sau scrie-ne direct la";

export function ContactForm() {
  const hydrated = useHydrated();
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [validated, setValidated] = useState(false);
  const keyConfigured = web3formsAccessKey().length > 0;
  const locked = status === "submitting" || !keyConfigured;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const name = String(fd.get("name") ?? "").trim();
    const email = String(fd.get("email") ?? "").trim();
    const message = String(fd.get("message") ?? "").trim();
    const telefon = String(fd.get("telefon") ?? "").trim();

    // A name or message made only of spaces passes `required`; treat it as empty.
    for (const field of ["name", "message"] as const) {
      const el = form.elements.namedItem(field) as HTMLInputElement | HTMLTextAreaElement;
      el.setCustomValidity(String(fd.get(field) ?? "").trim() ? "" : "empty");
    }
    if (!form.checkValidity()) {
      setValidated(true);
      setErrorMsg(null);
      setStatus("idle");
      form.querySelector<HTMLElement>(":invalid")?.focus();
      return;
    }

    const accessKey = web3formsAccessKey();
    if (!accessKey) return;

    // Filled only by bots: the field is hidden from people. Pretend it worked.
    if (fd.get("botcheck")) {
      setStatus("success");
      return;
    }

    setStatus("submitting");
    setErrorMsg(null);

    const payload: Record<string, string> = {
      access_key: accessKey,
      subject: `Mesaj site — ${name}`.slice(0, 200),
      name: name.slice(0, 200),
      email,
      message: message.slice(0, 10000),
    };
    if (telefon) {
      payload.telefon = telefon.slice(0, 40);
    }

    try {
      const r = await fetch(WEB3FORMS_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = (await r.json().catch(() => ({}))) as Web3FormsResult;

      if (r.ok && data.success) {
        trackConversion("contact");
        setStatus("success");
        setValidated(false);
        return;
      }

      setErrorMsg(
        r.status === 429
          ? "Prea multe încercări într-un timp scurt. Încearcă din nou peste câteva minute sau scrie-ne direct la"
          : SEND_FAILED
      );
      setStatus("error");
    } catch {
      setErrorMsg(
        "Mesajul nu a plecat: verifică conexiunea la internet și încearcă din nou, sau scrie-ne direct la"
      );
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div className="contact-form-panel contact-form-panel--sent" role="status">
        <h2 className="contact-form-heading" tabIndex={-1} ref={(el) => el?.focus()}>
          Mesaj trimis
        </h2>
        <p>Mulțumim! Îți răspundem pe e-mail cât de curând putem.</p>
        <button type="button" className="btn-va btn-va-outline" onClick={() => setStatus("idle")}>
          Trimite alt mesaj
        </button>
      </div>
    );
  }

  const optional = <span className="contact-optional">(opțional)</span>;
  const mailLink = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

  return (
    <div className="contact-form-panel">
      <h2 className="contact-form-heading">Scrie-ne un mesaj</h2>
      {!keyConfigured ? (
        <p className="contact-form-notice" role="status">
          Formularul nu este disponibil acum. Scrie-ne la {mailLink} sau sună-ne.
        </p>
      ) : null}
      <form
        className={`contact-form${validated ? " was-validated" : ""}`}
        onSubmit={onSubmit}
        noValidate
      >
        <div className="contact-field">
          <label htmlFor="contact-name" className="form-label">
            Nume
          </label>
          <input
            type="text"
            className="form-control"
            id="contact-name"
            name="name"
            required
            maxLength={200}
            disabled={locked}
            autoComplete="name"
            onInput={(e) => e.currentTarget.setCustomValidity("")}
          />
          <div className="invalid-feedback">Scrie-ți numele.</div>
        </div>
        <div className="contact-field-row">
          <div className="contact-field">
            <label htmlFor="contact-email" className="form-label">
              E-mail
            </label>
            <input
              type="email"
              className="form-control"
              id="contact-email"
              name="email"
              required
              maxLength={254}
              disabled={locked}
              autoComplete="email"
              inputMode="email"
            />
            <div className="invalid-feedback">
              Scrie o adresă de e-mail validă, ca să îți putem răspunde.
            </div>
          </div>
          <div className="contact-field">
            <label htmlFor="contact-tel" className="form-label">
              Telefon {optional}
            </label>
            <input
              type="tel"
              className="form-control"
              id="contact-tel"
              name="telefon"
              maxLength={40}
              disabled={locked}
              autoComplete="tel"
              inputMode="tel"
            />
          </div>
        </div>
        <div className="contact-field">
          <label htmlFor="contact-message" className="form-label">
            Mesaj
          </label>
          <textarea
            className="form-control"
            id="contact-message"
            name="message"
            rows={6}
            required
            maxLength={10000}
            disabled={locked}
            onInput={(e) => e.currentTarget.setCustomValidity("")}
          />
          <div className="invalid-feedback">Scrie mesajul.</div>
        </div>
        <input
          type="checkbox"
          name="botcheck"
          className="contact-botcheck"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />
        {errorMsg ? (
          <p className="contact-form-error" role="alert">
            {errorMsg} {mailLink}.
          </p>
        ) : null}
        <button type="submit" className="btn-va contact-submit" disabled={!hydrated || locked}>
          {status === "submitting" ? "Se trimite…" : "Trimite mesajul"}
        </button>
      </form>
    </div>
  );
}
