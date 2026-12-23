'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { MedrastyFooter } from '@/components/medrasty/MedrastyFooter';
import { MedrastyNavbar } from '@/components/medrasty/MedrastyNavbar';
import { api } from '@/lib/api';


const ReinitialisationForm = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const telephone = searchParams?.get('tel') ?? '';
  const otp = searchParams?.get('otp') ?? '';

  const [motDePasse, setMotDePasse] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (motDePasse !== confirmation) { setError('Les mots de passe ne correspondent pas.'); return; }
    if (motDePasse.length < 6) { setError('Le mot de passe doit contenir au moins 6 caractères.'); return; }
    setLoading(true);
    setError('');
    try {
      await api.confirmReset(telephone, otp, motDePasse);
      setDone(true);
      setTimeout(() => router.push('/connexion'), 2500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Code invalide ou expiré.';
      setError(msg);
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

            {/* Étapes */}
            <div className="mb-6 flex items-center justify-center gap-2">
              {[
                { n: 1, label: 'Téléphone' },
                { n: 2, label: 'Code' },
                { n: 3, label: 'Mot de passe' },
              ].map((s, i) => (
                <div key={s.n} className="flex items-center gap-2">
                  <div className="flex flex-col items-center">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${done || s.n <= 3 ? 'bg-white text-primary-700' : 'border border-white/30 text-white/40'}`}>
                      {s.n < 3 ? '✓' : done ? '✓' : '3'}
                    </div>
                    <span className="mt-1 text-xs font-medium text-white">{s.label}</span>
                  </div>
                  {i < 2 && <div className="mb-4 h-px w-10 bg-white/60" />}
                </div>
              ))}
            </div>

            {/* Carte */}
            <div className="rounded-2xl bg-white/10 p-8 shadow-2xl backdrop-blur-md border border-white/20">

              {done ? (
                <div className="py-4 text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-500/20 text-3xl border border-green-400/30">
                    ✅
                  </div>
                  <h1 className="text-2xl font-bold text-white">Mot de passe modifié !</h1>
                  <p className="mt-2 text-sm text-white/60">
                    Redirection vers la connexion...
                  </p>
                </div>
              ) : (
                <>
                  <div className="mb-6 text-center">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white/15 text-2xl border border-white/20">
                      🔑
                    </div>
                    <h1 className="text-2xl font-bold text-white">Nouveau mot de passe</h1>
                    <p className="mt-1.5 text-sm text-white/60">
                      Choisissez un mot de passe sécurisé pour votre compte
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="motDePasse" className="mb-1.5 block text-sm font-medium text-white/80">
                        Nouveau mot de passe
                      </label>
                      <div className="relative">
                        <input
                          id="motDePasse"
                          type={showPass ? 'text' : 'password'}
                          value={motDePasse}
                          onChange={(e) => { setMotDePasse(e.target.value); setError(''); }}
                          placeholder="••••••••"
                          required
                          className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 pr-12 text-white placeholder-white/40 backdrop-blur-sm focus:border-white/50 focus:outline-none focus:ring-2 focus:ring-white/20"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass((v) => !v)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition"
                          tabIndex={-1}
                        >
                          {showPass ? (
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

                    <div>
                      <label htmlFor="confirmation" className="mb-1.5 block text-sm font-medium text-white/80">
                        Confirmer le mot de passe
                      </label>
                      <input
                        id="confirmation"
                        type={showPass ? 'text' : 'password'}
                        value={confirmation}
                        onChange={(e) => { setConfirmation(e.target.value); setError(''); }}
                        placeholder="••••••••"
                        required
                        className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-white placeholder-white/40 backdrop-blur-sm focus:border-white/50 focus:outline-none focus:ring-2 focus:ring-white/20"
                      />
                    </div>

                    {error && (
                      <p className="rounded-xl bg-red-500/30 px-4 py-2 text-sm text-red-200 border border-red-400/30">
                        ⚠️ {error}
                        {(error.includes('expiré') || error.includes('utilisé') || error.includes('incorrect')) && (
                          <> — <a href="/mot-de-passe-oublie" className="underline font-semibold">Demander un nouveau code</a></>
                        )}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full rounded-[2px] bg-white py-3 text-base font-bold text-primary-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-primary-50 hover:shadow-xl active:scale-95 disabled:opacity-60"
                    >
                      {loading ? 'Enregistrement...' : 'Réinitialiser le mot de passe →'}
                    </button>
                  </form>
                </>
              )}

            </div>

          </div>
        </main>
      </div>

      <MedrastyFooter variant="blue" />
    </div>
  );
};

const ReinitialisationPage = () => (
  <Suspense>
    <ReinitialisationForm />
  </Suspense>
);

export default ReinitialisationPage;
