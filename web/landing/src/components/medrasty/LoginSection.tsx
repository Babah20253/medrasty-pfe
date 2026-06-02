'use client';

import { getDashboardUrl } from '@/lib/dashboard';
import { ACCENT_STYLES, ROLES } from '@/lib/roles';

import { RoleIcon } from './RoleIcon';

const LoginSection = () => (
  <section id="connexion" className="py-16">
    <div className="mx-auto max-w-screen-lg px-4">
      <div className="mb-10 text-center">
        <h2 className="text-4xl font-bold text-gray-900">
          Connexion intelligente
        </h2>
        <p className="mt-4 text-xl text-gray-600">
          Sélectionnez votre rôle pour accéder à votre page de connexion dédiée
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ROLES.map((role) => {
          const accent = ACCENT_STYLES[role.accent];
          const targetHref =
            role.id === 'super-admin' ? getDashboardUrl(role.id) : role.href;

          return (
            <a
              key={role.id}
              href={targetHref}
              className={`group rounded-xl border-2 bg-white p-5 text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-lg ${accent.border} ${accent.hoverMuted}`}
            >
              <span
                className={`inline-flex h-11 w-11 items-center justify-center rounded-lg ${accent.bgMuted} ${accent.text}`}
                aria-hidden
              >
                <RoleIcon roleId={role.id} className="h-6 w-6" />
              </span>
              <span className={`mt-2 block font-bold ${accent.text}`}>
                {role.label}
              </span>
              <span className="mt-1 block text-sm text-gray-500 transition group-hover:text-gray-700">
                Se connecter →
              </span>
            </a>
          );
        })}
      </div>
    </div>
  </section>
);

export { LoginSection };
