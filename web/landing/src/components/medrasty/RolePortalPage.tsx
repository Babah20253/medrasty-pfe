'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { ReactNode } from 'react';

import { api } from '@/lib/api';
import { roleToRoleId, saveSession } from '@/lib/auth';
import { getDashboardUrl } from '@/lib/dashboard';
import type { RoleConfig, RoleId } from '@/lib/roles';

import { MedrastyFooter } from './MedrastyFooter';
import { MedrastyNavbar } from './MedrastyNavbar';

type RolePortalPageProps = {
  role: RoleConfig;
  preview?: ReactNode;
};

const RolePortalPage = ({ role }: RolePortalPageProps) => {
  const [telephone, setTelephone] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const phone = telephone.replace(/\D/g, '').trim();
    if (phone.length !== 8 || !['2', '3', '4'].includes(phone[0]!)) {
      setError('Numéro invalide : 8 chiffres, commence par 2, 3 ou 4.');
      return;
    }
    setLoading(true);
    try {
      const data = await api.login(phone, motDePasse.trim());
      saveSession(data.access, data.refresh, data.role, data.school_id, data.school_type, data.user);
      const roleId = roleToRoleId(data.role) as RoleId;
      const params = new URLSearchParams({
        access: data.access,
        refresh: data.refresh,
        role: data.role,
        school_id: String(data.school_id ?? ''),
        school_type: String(data.school_type ?? ''),
        user: JSON.stringify(data.user),
      });
      window.location.href = `${getDashboardUrl(roleId)}?${params.toString()}`;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Identifiants incorrects.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <div
        className="relative flex flex-1 flex-col"
        style={{ backgroundImage: 'url(/images/pixelbackground.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundAttachment: 'fixed' }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary-900/85 via-primary-800/70 to-primary-600/50 pointer-events-none" />

        <MedrastyNavbar />

        <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-24 md:py-32">
          <div className="w-full max-w-md">

            {/* En-tête rôle */}
            <div className="mb-6 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 text-3xl border border-white/20 backdrop-blur-sm">
                {role.icon}
              </div>
              <h1 className="text-2xl font-bold text-white">{role.portalTitle}</h1>
              <p className="mt-1 text-sm text-white/60">{role.portalDescription}</p>
            </div>

            {/* Carte de connexion */}
            <div className="rounded-2xl bg-white/10 p-8 shadow-2xl backdrop-blur-md border border-white/20">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="telephone" className="mb-1.5 block text-sm font-medium text-white/80">
                    Numéro de téléphone
                  </label>
                  <input
                    id="telephone"
                    type="text"
                    inputMode="numeric"
                    value={telephone}
                    onChange={(e) => { setTelephone(e.target.value.replace(/\D/g, '')); setError(''); }}
                    placeholder="XXXXXXXX"
                    required
                    maxLength={8}
                    className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-white placeholder-white/40 backdrop-blur-sm focus:border-white/50 focus:outline-none focus:ring-2 focus:ring-white/20"
                  />
                </div>

                <div>
                  <label htmlFor="motDePasse" className="mb-1.5 block text-sm font-medium text-white/80">
                    Mot de passe
                  </label>
                  <div className="relative">
                    <input
                      id="motDePasse"
                      type={showPassword ? 'text' : 'password'}
                      value={motDePasse}
                      onChange={(e) => { setMotDePasse(e.target.value); setError(''); }}
                      placeholder="••••••••"
                      required
                      className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 pr-12 text-white placeholder-white/40 backdrop-blur-sm focus:border-white/50 focus:outline-none focus:ring-2 focus:ring-white/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition"
                      tabIndex={-1}
                    >
                      {showPassword ? (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                          <line x1="1" y1="1" x2="23" y2="23"/>
                        </svg>
                      ) : (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                          <circle cx="12" cy="12" r="3"/>
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {error && (
                  <p className="rounded-xl bg-red-500/30 px-4 py-2 text-sm text-red-200 border border-red-400/30">
                    ⚠️ {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-[2px] bg-white py-3 text-base font-bold text-primary-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-primary-50 hover:shadow-xl active:scale-95 disabled:opacity-60"
                >
                  {loading ? 'Connexion...' : 'Se connecter'}
                </button>

                <div className="text-center">
                  <Link href="/mot-de-passe-oublie" className="text-sm text-white/60 hover:text-white hover:underline transition">
                    Mot de passe oublié ?
                  </Link>
                </div>
              </form>
            </div>

            <div className="mt-5 text-center">
              <Link href="/#connexion" className="text-sm text-white/50 hover:text-white transition">
                ← Changer de portail
              </Link>
            </div>

          </div>
        </main>
      </div>

      <MedrastyFooter variant="blue" />
    </div>
  );
};

export { RolePortalPage };
