'use client';

import { useEffect } from 'react';

import { getDashboardUrl } from '@/lib/dashboard';
import { ACCENT_STYLES, ROLES } from '@/lib/roles';

import { RoleIcon } from './RoleIcon';

type LoginModalProps = {
  open: boolean;
  onClose: () => void;
};

const LoginModal = ({ open, onClose }: LoginModalProps) => {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (open) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-6 flex items-center justify-between">
          <h2
            id="login-modal-title"
            className="text-2xl font-bold text-gray-900"
          >
            Choisir votre rôle
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>
        <p className="mb-6 text-gray-600">
          Sélectionnez votre profil pour ouvrir le tableau de bord correspondant.
        </p>
        <ul className="space-y-2">
          {ROLES.map((role) => {
            const accent = ACCENT_STYLES[role.accent];
            return (
              <li key={role.id}>
                <a
                  href={getDashboardUrl(role.id)}
                  onClick={onClose}
                  className={`flex items-center gap-3 rounded-lg border px-4 py-3 transition hover:shadow ${accent.border} ${accent.bgMuted}`}
                >
                  <span
                    className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-white/80"
                    aria-hidden
                  >
                    <RoleIcon roleId={role.id} className={`h-5 w-5 ${accent.text}`} />
                  </span>
                  <span className={`font-semibold ${accent.text}`}>
                    {role.label}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};

export { LoginModal };
