import Link from 'next/link';

const MedrastyNavbar = () => (
  <nav className="border-b border-gray-200 bg-white">
    <div className="mx-auto flex max-w-screen-xl items-center justify-between p-4">
      <Link href="/" className="text-2xl font-bold text-primary-600">
        Medrasty
      </Link>
      <div className="hidden gap-6 text-sm font-medium text-gray-600 md:flex">
        <a href="#portails" className="hover:text-primary-600">
          Portails
        </a>
        <a href="#fonctionnement" className="hover:text-primary-600">
          Fonctionnement
        </a>
        <a href="#apercu" className="hover:text-primary-600">
          Aperçu
        </a>
        <a href="#fonctionnalites" className="hover:text-primary-600">
          Fonctionnalités
        </a>
        <a href="#connexion" className="hover:text-primary-600">
          Connexion
        </a>
      </div>
    </div>
  </nav>
);

export { MedrastyNavbar };
