'use client';

type MedrastyHeroProps = {
  onConnexionClick: () => void;
};

const MedrastyHero = ({ onConnexionClick }: MedrastyHeroProps) => (
  <section className="relative overflow-hidden bg-gradient-to-b from-primary-100 via-white to-white py-20">
    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(14,116,144,0.12),transparent_40%),radial-gradient(circle_at_80%_10%,rgba(59,130,246,0.14),transparent_36%)]" />
    <div className="mx-auto max-w-screen-lg px-4 text-center">
      <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-primary-600">
        Plateforme intelligente
      </p>
      <h1 className="text-5xl font-bold leading-tight text-gray-900 md:text-6xl">
        Medrasty
      </h1>
      <p className="mt-4 text-2xl font-semibold text-gray-800 md:text-3xl">
        Plateforme Intelligente de Gestion Scolaire
      </p>
      <p className="mx-auto mt-6 max-w-2xl text-lg text-gray-600 md:text-xl">
        Une solution centralisée reliant administration, enseignants,
        supervision et parents dans un même environnement sécurisé.
      </p>
      <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
        <button
          type="button"
          onClick={onConnexionClick}
          className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-8 py-3 text-lg font-semibold text-white shadow-lg shadow-primary-300/60 transition hover:-translate-y-0.5 hover:bg-primary-700 hover:shadow-xl hover:shadow-primary-300/70"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
            <path
              d="M8 11V8.8C8 6.7 9.8 5 12 5s4 1.7 4 3.8V11"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <rect
              x="6"
              y="11"
              width="12"
              height="8"
              rx="2"
              stroke="currentColor"
              strokeWidth="1.8"
            />
          </svg>
          Connexion
        </button>
        <a
          href="#portails"
          className="rounded-lg border-2 border-primary-500 bg-white/80 px-8 py-3 text-lg font-semibold text-primary-700 transition hover:-translate-y-0.5 hover:bg-primary-100"
        >
          Découvrir le système
        </a>
      </div>
    </div>
  </section>
);

export { MedrastyHero };
