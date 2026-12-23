'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';

import { MedrastyFooter } from '@/components/medrasty/MedrastyFooter';
import { MedrastyNavbar } from '@/components/medrasty/MedrastyNavbar';
import { api } from '@/lib/api';

const OTP_LENGTH = 6;
const DELAYS = [60, 120, 300]; // 1 min → 2 min → 5 min

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

const VerificationOtpForm = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const telephone = searchParams?.get('tel') ?? '';

  const [digits, setDigits]       = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [error, setError]         = useState('');
  const [countdown, setCountdown] = useState(DELAYS[0]!);
  const [resendCount, setResendCount] = useState(0);
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState('');
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startTimer = (seconds: number) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setCountdown(seconds);
    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) { clearInterval(timerRef.current!); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    startTimer(DELAYS[0]!);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  const handleChange = (index: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    const next = [...digits];
    next[index] = value;
    setDigits(next);
    if (value && index < OTP_LENGTH - 1) inputs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) inputs.current[index - 1]?.focus();
  };

  const [verifying, setVerifying] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const otp = digits.join('');
    if (otp.length < OTP_LENGTH) { setError('Veuillez entrer le code complet.'); return; }
    setVerifying(true);
    setError('');
    try {
      await api.verifyOtp(telephone, otp);
      router.push(`/reinitialiser-mot-de-passe?tel=${encodeURIComponent(telephone)}&otp=${encodeURIComponent(otp)}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Code invalide.');
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || resending) return;
    setResending(true);
    setResendMsg('');
    setError('');
    try {
      await api.requestOtp(telephone);
      const next = resendCount + 1;
      setResendCount(next);
      const delay = DELAYS[Math.min(next, DELAYS.length - 1)]!;
      startTimer(delay);
      setDigits(Array(OTP_LENGTH).fill(''));
      setResendMsg('Code renvoyé !');
      setTimeout(() => setResendMsg(''), 3000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur lors du renvoi.');
    } finally {
      setResending(false);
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
                    <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${s.n <= 2 ? 'bg-white text-primary-700' : 'border border-white/30 text-white/40'}`}>
                      {s.n < 2 ? '✓' : s.n === 2 ? '2' : s.n}
                    </div>
                    <span className={`mt-1 text-xs font-medium ${s.n <= 2 ? 'text-white' : 'text-white/40'}`}>{s.label}</span>
                  </div>
                  {i < 2 && <div className={`mb-4 h-px w-10 ${s.n < 2 ? 'bg-white/60' : 'bg-white/20'}`} />}
                </div>
              ))}
            </div>

            {/* Carte */}
            <div className="rounded-2xl bg-white/10 p-8 shadow-2xl backdrop-blur-md border border-white/20">
              <div className="mb-6 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white/15 text-2xl border border-white/20">
                  🔐
                </div>
                <h1 className="text-2xl font-bold text-white">Code de vérification</h1>
                <p className="mt-1.5 text-sm text-white/60">
                  Un code a été envoyé au{' '}
                  <span className="font-semibold text-white/90">{telephone}</span>
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="flex justify-center gap-2.5">
                  {digits.map((digit, i) => (
                    <input
                      key={i}
                      ref={(el) => { inputs.current[i] = el; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => { handleChange(i, e.target.value); setError(''); }}
                      onKeyDown={(e) => handleKeyDown(i, e)}
                      className="h-14 w-11 rounded-xl border-2 border-white/20 bg-white/10 text-center text-xl font-bold text-white backdrop-blur-sm focus:border-white/60 focus:outline-none focus:ring-2 focus:ring-white/20"
                    />
                  ))}
                </div>

                {error && (
                  <p className="rounded-xl bg-red-500/30 px-4 py-2 text-center text-sm text-red-200 border border-red-400/30">
                    ⚠️ {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={verifying}
                  className="w-full rounded-[2px] bg-white py-3 text-base font-bold text-primary-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-primary-50 hover:shadow-xl active:scale-95 disabled:opacity-60"
                >
                  {verifying ? 'Vérification...' : 'Vérifier le code →'}
                </button>
              </form>

              {/* Renvoyer le code */}
              <div className="mt-5 text-center">
                {resendMsg ? (
                  <p className="text-sm font-medium text-green-300">✓ {resendMsg}</p>
                ) : countdown > 0 ? (
                  <p className="text-sm text-white/50">
                    Renvoyer le code dans{' '}
                    <span className="font-bold tabular-nums text-white/80">{fmt(countdown)}</span>
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={resending}
                    className="text-sm font-semibold text-white/80 underline underline-offset-2 hover:text-white transition disabled:opacity-50"
                  >
                    {resending ? 'Envoi...' : 'Renvoyer le code'}
                  </button>
                )}
              </div>
            </div>

          </div>
        </main>
      </div>

      <MedrastyFooter variant="blue" />
    </div>
  );
};

const VerificationOtpPage = () => (
  <Suspense>
    <VerificationOtpForm />
  </Suspense>
);

export default VerificationOtpPage;
