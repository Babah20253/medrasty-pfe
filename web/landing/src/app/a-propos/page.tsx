'use client';

import { MedrastyFooter } from '@/components/medrasty/MedrastyFooter';
import { MedrastyNavbar } from '@/components/medrasty/MedrastyNavbar';
import { useLanguage } from '@/components/medrasty/LanguageProvider';

const AProposPage = () => {
  const { t } = useLanguage();
  const a = t.about;

  return (
    <div className="flex min-h-screen flex-col">
      <div
        className="relative flex flex-1 flex-col"
        style={{ backgroundImage: 'url(/images/pixelbackground.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundAttachment: 'fixed' }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary-900/85 via-primary-800/70 to-primary-600/50 pointer-events-none" />

        <MedrastyNavbar />

        <main className="relative z-10 flex flex-1 items-center justify-center px-6 py-24">
          <div className="max-w-2xl text-center">
            <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-primary-200">
              {a.tag}
            </p>
            <h1 className="mb-6 text-4xl font-bold text-white md:text-5xl">
              {a.title}
            </h1>
            <p className="mb-4 text-lg leading-relaxed text-white/80">
              {a.desc}
            </p>
            <p className="text-lg leading-relaxed text-white/70">
              {a.desc2}
            </p>
          </div>
        </main>
      </div>

      <MedrastyFooter variant="blue" />
    </div>
  );
};

export default AProposPage;
