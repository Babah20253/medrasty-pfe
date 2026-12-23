'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { MedrastyFooter } from '@/components/medrasty/MedrastyFooter';
import { MedrastyNavbar } from '@/components/medrasty/MedrastyNavbar';
import { api } from '@/lib/api';

function validatePhone(raw: string): string | null {
  const p = raw.replace(/\D/g, '');
  if (p.length !== 8) return 'Le numéro doit contenir exactement 8 chiffres.';
  if (!['2', '3', '4'].includes(p[0]!)) return 'Le numéro doit commencer par 2, 3 ou 4.';
  return null;
}

const MotDePasseOubliePage = () => {
  const router = useRouter();
  const [telephone, setTelephone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const phoneError = validatePhone(telephone);
    if (phoneError) { setError(phoneError); return; }
    setError('');
    setLoading(true);
    try {
      await api.requestOtp(telephone.replace(/\D/g, ''));
      router.push(`/verification-otp?tel=${encodeURIComponent(telephone.replace(/\D/g, ''))}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Numéro introuvable.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="flex min-h-screen flex-col relative"
      style={{
        backgroundImage: 'linear-gradient(to bottom right, rgba(15,30,70,0.85), rgba(20,50,100,0.70), rgba(30,80,130,0.50)), url(/images/pixelbackground.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
        backgroundColor: '#0f1e46',
      }}
    >
      <div className="relative flex flex-1 flex-col">

        <MedrastyNavbar />

        <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-24 md:py-32">
          <div className="w-full max-w-[370px] md:max-w-[440px]">

            {/* Étapes */}
            <div className="mb-6 flex items-center justify-center gap-2">
              {[
                { n: 1, label: 'Téléphone' },
                { n: 2, label: 'Code' },
                { n: 3, label: 'Mot de passe' },
              ].map((s, i) => (
                <div key={s.n} className="flex items-center gap-2">
                  <div className="flex flex-col items-center">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${s.n === 1 ? 'bg-white text-primary-700' : 'border border-white/30 text-white/40'}`}>
                      {s.n}
                    </div>
                    <span className={`mt-1 text-xs font-medium ${s.n === 1 ? 'text-white' : 'text-white/40'}`}>{s.label}</span>
                  </div>
                  {i < 2 && <div className="mb-4 h-px w-10 bg-white/20" />}
                </div>
              ))}
            </div>

            {/* Carte */}
            <div className="rounded-2xl bg-white/10 p-8 shadow-2xl backdrop-blur-md border border-white/20">
              <div className="mb-6 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-white/15 border border-white/20 overflow-hidden">
                  <img src="/images/logo/DOC-ICON-MOTDEPASSEOUBLIER.gif" alt="" className="h-10 w-10 object-contain" />
                </div>
                <h1 className="text-2xl font-bold text-white">Mot de passe oublié ?</h1>
                <p className="mt-1.5 text-sm text-white/60">
                  Entrez votre numéro de téléphone pour recevoir un code de vérification
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="telephone" className="mb-1.5 block text-sm font-medium text-white/80">
                    Numéro de téléphone
                  </label>
                  <input
                    id="telephone"
                    type="tel"
                    inputMode="numeric"
                    value={telephone}
                    onChange={(e) => { setTelephone(e.target.value.replace(/\D/g, '')); setError(''); }}
                    placeholder="ex : 22000000"
                    maxLength={8}
                    required
                    className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-white placeholder-white/40 backdrop-blur-sm focus:border-white/50 focus:outline-none focus:ring-2 focus:ring-white/20"
                  />
                  <p className="mt-1 text-xs text-white/40">8 chiffres · commence par 2, 3 ou 4 · sans +222</p>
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
                  {loading ? 'Envoi en cours...' : 'Envoyer le code →'}
                </button>
              </form>

              <div className="mt-5 text-center">
                <a href="/connexion" className="text-sm text-white/50 hover:text-white transition">
                  ← Retour à la connexion
                </a>
              </div>
            </div>

          </div>
        </main>
      </div>

      <MedrastyFooter variant="blue" />
    </div>
  );
};

export default MotDePasseOubliePage;
