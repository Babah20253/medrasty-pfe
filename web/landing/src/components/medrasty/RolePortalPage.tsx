import Link from 'next/link';
import type { ReactNode } from 'react';

import { getDashboardUrl } from '@/lib/dashboard';
import type { RoleConfig } from '@/lib/roles';
import { ACCENT_STYLES } from '@/lib/roles';

import { MedrastyFooter } from './MedrastyFooter';
import { MedrastyNavbar } from './MedrastyNavbar';
import { RoleIcon } from './RoleIcon';

type RolePortalPageProps = {
  role: RoleConfig;
  preview: ReactNode;
};

const RolePortalPage = ({ role, preview }: RolePortalPageProps) => {
  const accent = ACCENT_STYLES[role.accent];

  return (
    <div className="min-h-screen text-gray-600 antialiased">
      <MedrastyNavbar />
      <main className="mx-auto max-w-screen-lg px-4 py-12">
        <div className="mb-8 text-center">
          <span
            className={`inline-flex h-16 w-16 items-center justify-center rounded-xl border-2 bg-white shadow-sm ${accent.border} ${accent.text}`}
            aria-hidden
          >
            <RoleIcon roleId={role.id} className="h-8 w-8" />
          </span>
          <h1 className={`mt-4 text-3xl font-bold ${accent.text}`}>
            {role.portalTitle}
          </h1>
          <p className="mt-2 text-lg text-gray-600">{role.portalDescription}</p>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <section
            className={`rounded-xl border-2 bg-white p-8 shadow-md ${accent.border}`}
          >
            <h2 className="text-xl font-bold text-gray-900">Connexion</h2>
            <p className="mt-2 text-sm text-gray-500">
              Accédez à votre tableau de bord {role.label}
            </p>
            <form className="mt-6 space-y-4" action={getDashboardUrl(role.id)} method="get">
              <div>
                <label
                  htmlFor={`email-${role.id}`}
                  className="block text-sm font-medium text-gray-700"
                >
                  Email
                </label>
                <input
                  id={`email-${role.id}`}
                  type="email"
                  name="email"
                  autoComplete="email"
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                  placeholder="vous@etablissement.fr"
                />
              </div>
              <div>
                <label
                  htmlFor={`password-${role.id}`}
                  className="block text-sm font-medium text-gray-700"
                >
                  Mot de passe
                </label>
                <input
                  id={`password-${role.id}`}
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
              </div>
              <button
                type="submit"
                className={`w-full rounded-md px-4 py-3 font-semibold text-white transition ${accent.button}`}
              >
                Se connecter
              </button>
            </form>
            <Link
              href="/"
              className="mt-4 inline-block text-sm text-primary-600 hover:underline"
            >
              ← Retour au portail principal
            </Link>
          </section>

          <section>
            <h2 className="mb-4 text-lg font-bold text-gray-900">
              Aperçu du tableau de bord
            </h2>
            {preview}
            <ul className="mt-6 space-y-2">
              {role.dashboardHighlights.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2 text-sm text-gray-600"
                >
                  <span className={`size-2 rounded-full ${accent.bg}`} />
                  {item}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <MedrastyFooter />
    </div>
  );
};

export { RolePortalPage };
