import Link from "next/link";

type Action = { href: string; label: string };

type Props = {
  title?: string;
  text?: string;
  primary?: Action;
  secondary?: Action;
};

/** Closing call to action shared by the inner pages. */
export function CtaBand({
  title = "Ajută-ne să ajutăm mai departe",
  text = "Formularul 230 durează un minut și nu te costă nimic: până la 3,5% din impozitul tău ajunge la proiectele noastre din Dej.",
  primary = { href: "/cum-pot-ajuta#formular-230", label: "Completează formularul 230" },
  secondary = { href: "/cum-pot-ajuta#donez", label: "Donează" },
}: Props) {
  return (
    <section className="cta-band">
      <div className="cta-band-inner">
        <div>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        <div className="cta-band-actions">
          <Link className="btn-va btn-va-light" href={primary.href}>
            {primary.label}
          </Link>
          <Link className="btn-va btn-va-ghost-light" href={secondary.href}>
            {secondary.label}
          </Link>
        </div>
      </div>
    </section>
  );
}
