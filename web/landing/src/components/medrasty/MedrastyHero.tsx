'use client';

import Link from 'next/link';
import { useLanguage } from './LanguageProvider';

const MedrastyHero = () => {
  const { t } = useLanguage();
  const h = t.hero;

  return (
    <section
      className="relative min-h-screen"
      style={{ backgroundImage: 'url(/images/pixelbackground.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundAttachment: 'fixed' }}
    >
      <div className="fixed inset-0 bg-gradient-to-br from-primary-900/80 via-primary-800/60 to-primary-600/40 pointer-events-none" />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-screen-xl flex-col items-start justify-center px-8 py-32 md:px-16">

        <p className="mb-6 text-sm font-bold tracking-widest text-primary-200 uppercase">
          {h.tag}
        </p>

        <h1 className="mb-4 max-w-3xl text-5xl font-black leading-tight text-white md:text-6xl">
          {h.title},&nbsp;
          <span className="text-white/80 font-semibold text-3xl md:text-4xl block mt-2">{h.subtitle}</span>
        </h1>

        <p className="mb-10 max-w-xl text-base text-white/70 md:text-lg leading-relaxed">
          {h.desc}
        </p>

        <div className="flex flex-wrap items-center gap-4">
          <Link href="/connexion" className="btn-slide btn-slide--primary">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
              <path d="M8 11V8.8C8 6.7 9.8 5 12 5s4 1.7 4 3.8V11" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              <rect x="6" y="11" width="12" height="8" rx="2" stroke="currentColor" strokeWidth="2"/>
            </svg>
            {h.cta}
          </Link>
          <Link href="/a-propos" className="btn-slide btn-slide--ghost">
            {h.learn}
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
              <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </Link>
        </div>

      </div>

      <p className="pointer-events-none absolute bottom-6 right-8 select-none text-8xl font-black text-white/5 md:text-9xl">
        Medrasty
      </p>
    </section>
  );
};

export { MedrastyHero };
