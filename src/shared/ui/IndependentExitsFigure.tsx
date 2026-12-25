import styles from "./IndependentExitsFigure.module.css";

/** Bağımsız çıkışı anlatan iki küçük çizim: yol sayısı aynı, sonuç farklı. */
export function IndependentExitsFigure() {
  return (
    <div className={styles.pair}>
      <figure>
        <svg viewBox="0 0 280 150" role="img" aria-label="Üç yol aynı kavşakta birleşiyor">
          <OpenGround />
          <g className={styles.road}>
            <path d="M44 75C70 30 96 34 132 70" />
            <path d="M44 75H132" />
            <path d="M44 75C70 120 96 116 132 80" />
            <path d="M138 75H236" />
          </g>
          <Village />
          <circle cx="135" cy="75" r="9" className={styles.critical} />
          <text x="150" y="60">
            ortak kavşak
          </text>
        </svg>
        <figcaption>
          <strong>1 bağımsız çıkış.</strong> Köyden üç yol çıkıyor ama hepsi aynı kavşaktan geçiyor.
          O kavşak kapanınca köy kapanır.
        </figcaption>
      </figure>
      <figure>
        <svg viewBox="0 0 280 150" role="img" aria-label="Üç yol birbirinden ayrı ilerliyor">
          <OpenGround />
          <g className={styles.road}>
            <path d="M44 75C80 18 150 18 236 40" />
            <path d="M44 75H236" />
            <path d="M44 75C80 132 150 132 236 110" />
          </g>
          <Village />
        </svg>
        <figcaption>
          <strong>3 bağımsız çıkış.</strong> Yollar hiçbir kavşağı paylaşmıyor. Biri kapanınca
          geriye iki yol kalır.
        </figcaption>
      </figure>
    </div>
  );
}

function Village() {
  return (
    <>
      <circle cx="44" cy="75" r="11" className={styles.village} />
      <text x="44" y="106" textAnchor="middle">
        köy
      </text>
    </>
  );
}

function OpenGround() {
  return (
    <>
      <rect x="228" y="12" width="46" height="126" rx="8" className={styles.open} />
      <text x="251" y="78" textAnchor="middle" transform="rotate(-90 251 75)">
        açık alan
      </text>
    </>
  );
}
