import Link from 'next/link';

const MedrastyFooter = () => (
  <footer className="border-t border-gray-200 bg-white py-8">
    <div className="mx-auto max-w-screen-xl px-4 text-center text-gray-600">
      <p className="font-semibold text-primary-600">Medrasty</p>
      <p className="mt-1 text-sm">
        Plateforme Intelligente de Gestion Scolaire
      </p>
      <p className="mt-4 text-xs text-gray-500">
        © {new Date().getFullYear()} Medrasty — Administration · Enseignement ·
        Supervision · Parents
      </p>
      <Link
        href="/"
        className="mt-4 inline-block text-sm text-primary-600 hover:underline"
      >
        Retour à l&apos;accueil
      </Link>
    </div>
  </footer>
);

export { MedrastyFooter };
