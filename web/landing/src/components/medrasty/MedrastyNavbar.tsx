'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage, type Lang } from './LanguageProvider';

const MedrastyNavbar = () => {
  const { t, lang, setLang } = useLanguage();
  const pathname = usePathname();

  const links = [
    { href: '/', label: t.nav.home },
    { href: '/a-propos', label: t.nav.about },
    { href: '/contact', label: t.nav.contact },
    { href: '/connexion', label: t.nav.login },
  ];

  const langs: { code: Lang; label: string }[] = [
    { code: 'fr', label: 'FR' },
    { code: 'en', label: 'EN' },
    { code: 'ar', label: 'ع' },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4">

      {/* Logo */}
      <Link href="/" className="flex items-center flex-shrink-0">
        <img
          src="/images/MEDRASTY_LOGO-PAGEHOME-claire.png"
          alt="Medrasty"
          style={{ height: '44px', width: 'auto' }}
        />
      </Link>

      {/* Pill nav — centré */}
      <div className="hidden md:flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2 py-2 backdrop-blur-md shadow-lg">
        {links.map(({ href, label }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`rounded-full px-5 py-1.5 text-sm font-medium transition-all ${
                active
                  ? 'bg-white text-primary-700 shadow-sm'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              {label}
            </Link>
          );
        })}
      </div>

      {/* Sélecteur de langue */}
      <div className="flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2 py-1.5 backdrop-blur-md">
        {langs.map(({ code, label }) => (
          <button
            key={code}
            onClick={() => setLang(code)}
            className={`rounded-full px-3 py-1 text-sm font-semibold transition-all ${
              lang === code
                ? 'bg-white text-primary-700 shadow-sm'
                : 'text-white/70 hover:text-white hover:bg-white/10'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

    </nav>
  );
};

export { MedrastyNavbar };
