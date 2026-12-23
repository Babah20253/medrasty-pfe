'use client';

import Link from 'next/link';
import { useLanguage } from './LanguageProvider';

const MedrastyFooter = ({ variant = 'white' }: { variant?: 'white' | 'blue' }) => {
  const { t } = useLanguage();
  const f = t.footer;
  const isBlue = variant === 'blue';

  return (
    <footer className={`py-8 ${isBlue ? 'bg-primary-700 border-t border-primary-600' : 'bg-white border-t border-gray-200'}`}>
      <div className={`mx-auto max-w-screen-xl px-4 text-center ${isBlue ? 'text-primary-100' : 'text-gray-600'}`}>
        <p className={`font-semibold ${isBlue ? 'text-white' : 'text-primary-600'}`}>Medrasty</p>
        <p className="mt-1 text-sm">{f.subtitle}</p>
        <p className={`mt-4 text-xs ${isBlue ? 'text-primary-200' : 'text-gray-500'}`}>{f.copy}</p>
        <Link
          href="/"
          className={`mt-4 inline-block text-sm hover:underline ${isBlue ? 'text-primary-200 hover:text-white' : 'text-primary-600'}`}
        >
          {f.back}
        </Link>
      </div>
    </footer>
  );
};

export { MedrastyFooter };
