import Link from "next/link";

type Props = { title?: string; text?: string };

/** Closing call to action shared by the inner pages. */
export function CtaBand({
  title = "Ajută-ne să ajutăm mai departe",
  text = "Formularul 230 durează un minut și nu te costă nimic: 3,5% din impozitul tău ajunge la proiectele noastre din Dej.",
}: Props) {
  return (
    <section className="cta-band">
      <div className="cta-band-inner">
        <div>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        <div className="cta-band-actions">
          <Link className="btn-va btn-va-light" href="/cum-pot-ajuta#formular-230">
            Completează formularul 230
          </Link>
          <Link className="btn-va btn-va-ghost-light" href="/cum-pot-ajuta#donez">
            Donează
          </Link>
        </div>
      </div>
    </section>
  );
}
