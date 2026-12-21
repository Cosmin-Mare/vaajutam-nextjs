"use client";

import { useCallback, useRef } from "react";
import { CONTACT_EMAIL } from "@/lib/site-contact";

export function DonationSections() {
  const recurrentRef = useRef<HTMLInputElement>(null);

  const redirectToDonationPage = useCallback((amount: number) => {
    const isReccurent = recurrentRef.current?.checked ?? false;
    switch (amount) {
      case 200:
        if (isReccurent) {
          window.open("https://buy.stripe.com/9AQ29LbOr8LI3qEfZ8", "_blank");
        } else {
          window.open("https://donate.stripe.com/8wM3dP9Gj0fc8KY004", "_blank");
        }
        break;
      case 100:
        if (isReccurent) {
          window.open("https://buy.stripe.com/dR64hTdWz7HE9P2bIR", "_blank");
        } else {
          window.open("https://donate.stripe.com/fZeeWxbOrgea3qE147", "_blank");
        }
        break;
      case 50:
        if (isReccurent) {
          window.open("https://buy.stripe.com/dR6cOpg4Hd1Y0es008", "_blank");
        } else {
          window.open("https://donate.stripe.com/9AQ15H3hVbXUgdqcMO", "_blank");
        }
        break;
      case 25:
        if (isReccurent) {
          window.open("https://buy.stripe.com/5kAbKl9Gj0fc0es4gn", "_blank");
        } else {
          window.open("https://donate.stripe.com/dR6g0B19NbXUf9m8wx", "_blank");
        }
        break;
      case 10:
        if (isReccurent) {
          window.open("https://buy.stripe.com/14k7u54lZaTQe5i14a", "_blank");
        } else {
          window.open("https://donate.stripe.com/aEU3dP9Gj2nkf9m144", "_blank");
        }
        break;
      default:
        if (isReccurent) {
          window.alert("Nu puteți face donații recurente pentru alte sume");
        } else {
          window.open("https://donate.stripe.com/6oE8y9g4H7HE8KY9AF", "_blank");
        }
        break;
    }
  }, []);

  return (
    <>
      <section id="donez" className="help-section">
        <div className="section-inner">
          <div className="help-section-head">
            <h2 className="section-title">Donează</h2>
            <p>
              Fiecare donație ajunge în proiectele noastre din Dej: rechizite, alimente, cadouri de
              sărbători și școli de vară pentru copii.
            </p>
          </div>

          <div className="donate-card">
            <h3>Donează online cu cardul</h3>
            <p className="donate-card-note">Plata se face sigur, prin Stripe, într-o pagină nouă.</p>
            <div className="form-check recurent-form donate-recurring">
              <input
                className="form-check-input recurent-check"
                ref={recurrentRef}
                type="checkbox"
                id="flexCheckDefault"
              />
              <label className="form-check-label" htmlFor="flexCheckDefault">
                Vreau să donez lunar
              </label>
            </div>
            <div className="donate-amounts">
              {[200, 100, 50, 25, 10].map((n) => (
                <button
                  key={n}
                  type="button"
                  className="donate-amount"
                  onClick={() => redirectToDonationPage(n)}
                >
                  {n} lei
                </button>
              ))}
              <button
                type="button"
                className="donate-amount donate-amount--other"
                onClick={() => redirectToDonationPage(-1)}
              >
                Altă sumă
              </button>
            </div>
          </div>

          <div className="donate-other" id="transfer">
            <div className="donate-method">
              <h3>Transfer bancar</h3>
              <dl>
                <dt>Beneficiar</dt>
                <dd>Asociația Vă Ajutăm din Dej</dd>
                <dt>CIF</dt>
                <dd>42960042</dd>
                <dt>Cont RON</dt>
                <dd className="iban">RO37BTRLRONCRT0565463401</dd>
                <dt>Cont EUR</dt>
                <dd className="iban">RO84BTRLEURCRT0565463401</dd>
              </dl>
            </div>
            <div className="donate-method">
              <h3>BT Pay</h3>
              <p>
                Trimite la numărul <a href="tel:+40723290245">0723 290 245</a>.
              </p>
            </div>
            <div className="donate-method">
              <h3>Revolut</h3>
              <a
                className="btn-va btn-va-outline btn-va-sm"
                href="https://revolut.me/cristimare"
                target="_blank"
                rel="noreferrer"
              >
                Donează prin Revolut
              </a>
            </div>
            <div className="donate-method">
              <h3>PayPal</h3>
              <a
                className="btn-va btn-va-outline btn-va-sm"
                href="https://www.paypal.com/donate?hosted_button_id=9U6DZGHKFV2LE"
                target="_blank"
                rel="noreferrer"
              >
                Donează prin PayPal
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="companii" className="help-section help-section--tint">
        <div className="section-inner help-split">
          <div>
            <h2 className="section-title">Pentru companii</h2>
            <p className="help-lead">
              Direcționează 20% din impozit către copiii din Dej, fără niciun cost pentru firmă.
            </p>
            <p>
              20% din impozitul pe profit sau pe venit datorat statului poate merge, prin
              sponsorizare, către Asociația Vă Ajutăm din Dej.
            </p>
          </div>
          <div>
            <h3 className="help-steps-title">Pașii sponsorizării</h3>
            <ol className="help-steps">
              <li>
                Calculați suma: 20% din impozitul pe profit sau pe venit, în limita a 0,75% din
                cifra de afaceri.
              </li>
              <li>
                Descărcați și completați{" "}
                <a
                  target="_blank"
                  rel="noreferrer"
                  href="https://docs.google.com/document/d/1X6phA3AZVLeSxdtzyncSnLscWUiGPNXq/edit#heading=h.gjdgxs"
                >
                  contractul de sponsorizare
                </a>{" "}
                în două exemplare și trimiteți-l la{" "}
                <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
              </li>
              <li>
                Faceți plata prin <a href="#transfer">transfer bancar</a>.
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section id="voluntar" className="help-section">
        <div className="section-inner help-split">
          <div>
            <h2 className="section-title">Fii voluntar</h2>
            <p className="help-lead">
              Vrei să te alături echipei noastre de voluntari? Te așteptăm cu drag.
            </p>
          </div>
          <div className="help-volunteer">
            <p>Scrie-ne câteva rânduri despre tine și te anunțăm la următoarea acțiune.</p>
            <a className="btn-va" href={`mailto:${CONTACT_EMAIL}`}>
              Scrie-ne la {CONTACT_EMAIL}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
