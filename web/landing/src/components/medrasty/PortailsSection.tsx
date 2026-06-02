import Link from 'next/link';

import { getDashboardUrl } from '@/lib/dashboard';
import { ACCENT_STYLES, ROLES } from '@/lib/roles';

import { RoleIcon } from './RoleIcon';

const PortailsSection = () => (
  <section id="portails" className="bg-gray-100 py-16">
    <div className="mx-auto max-w-screen-xl px-4">
      <div className="mb-12 text-center">
        <h2 className="text-4xl font-bold text-gray-900">
          Portails d&apos;accès
        </h2>
        <p className="mt-4 text-xl text-gray-600">
          Choisissez votre espace selon votre rôle dans l&apos;établissement
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {ROLES.map((role) => {
          const accent = ACCENT_STYLES[role.accent];
          return (
            <article
              key={role.id}
              className={`flex flex-col rounded-xl border-t-4 bg-white p-6 shadow-md transition duration-200 hover:-translate-y-1 hover:shadow-xl ${accent.border}`}
            >
              <span
                className={`inline-flex h-12 w-12 items-center justify-center rounded-lg ${accent.bgMuted} ${accent.text}`}
                aria-hidden
              >
                <RoleIcon roleId={role.id} className="h-7 w-7" />
              </span>
              <h3 className={`mt-4 text-xl font-bold ${accent.text}`}>
                {role.portalTitle}
              </h3>
              <p className="mt-2 grow text-gray-600">
                {role.portalDescription}
              </p>
              <div className="mt-6 flex flex-col gap-2">
                <a
                  href={getDashboardUrl(role.id)}
                  className={`inline-block rounded-md px-5 py-2 text-center text-sm font-semibold text-white transition ${accent.button}`}
                >
                  Ouvrir le tableau de bord
                </a>
                <Link
                  href={role.href}
                  className={`text-center text-sm font-medium ${accent.text} hover:underline`}
                >
                  Page portail
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  </section>
);

export { PortailsSection };
