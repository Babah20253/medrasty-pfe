import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import GlassCard from '../../components/GlassCard';
import { apiPost, getStoredUser } from '../../utils/api';

function validatePhone(raw) {
  const p = String(raw).replace(/\D/g, '');
  if (p.length !== 8) return 'ui.phone.errLength';
  if (!['2', '3', '4'].includes(p[0])) return 'ui.phone.errPrefix';
  return null;
}

const RESEND_DELAY = 60;
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function StepBar({ current }) {
  const { t } = useLanguage();
  const steps = [
    t('manager.changePasswordPage.step1Label'),
    t('manager.changePasswordPage.step2Label'),
    t('manager.changePasswordPage.step3Label'),
  ];
  return (
    <div className="step-bar" style={{ display: 'flex', gap: '0', marginBottom: '2rem' }}>
      {steps.map((label, i) => {
        const idx    = i + 1;
        const done   = idx < current;
        const active = idx === current;
        return (
          <div
            key={label}
            style={{
              flex: 1,
              textAlign: 'center',
              paddingBottom: '0.6rem',
              borderBottom: `3px solid ${done || active ? 'var(--brand-500, #465fff)' : 'var(--border-color, #e0e0e0)'}`,
            }}
          >
            <span style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              width: 28, height: 28, borderRadius: '50%', marginBottom: '0.3rem',
              background: done || active ? 'var(--brand-500, #465fff)' : 'var(--border-color, #e0e0e0)',
              color: done || active ? '#fff' : 'var(--text-muted)',
              fontWeight: 700, fontSize: '0.8rem',
            }}>
              {done ? '✓' : idx}
            </span>
            <p style={{
              fontSize: '0.75rem', margin: 0,
              color: active ? 'var(--brand-500, #465fff)' : done ? 'var(--text-secondary)' : 'var(--text-muted)',
              fontWeight: active ? 600 : 400,
            }}>
              {label}
            </p>
          </div>
        );
      })}
    </div>
  );
}

export default function DirectorChangePasswordPage() {
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const storedUser = getStoredUser();

  const [step, setStep]         = useState(1);
  const [phone, setPhone]       = useState(storedUser?.phone || '');
  const [otp, setOtp]           = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm]   = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [countdown, setCountdown] = useState(0);
  const timerRef = useRef(null);

  const clearError = () => setError('');

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setCountdown(RESEND_DELAY);
    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) { clearInterval(timerRef.current); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  const sendOtp = async () => {
    const phoneErr = validatePhone(phone);
    if (phoneErr) { setError(t(phoneErr)); return; }
    clearError();
    setLoading(true);
    try {
      await apiPost('/api/accounts/password-reset/request/', { phone: phone.replace(/\D/g, '') });
      addToast(t('manager.changePasswordPage.toastOtpSent'));
      startTimer();
      setStep(2);
    } catch (err) {
      setError(err?.message || t('manager.changePasswordPage.errOtpSend'));
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    if (countdown > 0 || loading) return;
    clearError();
    setLoading(true);
    try {
      await apiPost('/api/accounts/password-reset/request/', { phone: phone.replace(/\D/g, '') });
      addToast(t('manager.changePasswordPage.toastOtpSent'));
      startTimer();
      setOtp('');
    } catch (err) {
      setError(err?.message || t('manager.changePasswordPage.errOtpSend'));
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    const code = otp.replace(/\D/g, '');
    if (code.length !== 6) { setError(t('manager.changePasswordPage.errOtpInvalid')); return; }
    clearError();
    setLoading(true);
    try {
      await apiPost('/api/accounts/password-reset/verify-otp/', { phone: phone.replace(/\D/g, ''), code });
      setStep(3);
    } catch (err) {
      setError(err?.message || t('manager.changePasswordPage.errOtpInvalid'));
    } finally {
      setLoading(false);
    }
  };

  const submitPassword = async () => {
    if (!password) { setError(t('manager.changePasswordPage.errPasswordRequired')); return; }
    if (password.length < 6) { setError(t('manager.changePasswordPage.errPasswordShort')); return; }
    if (password !== confirm) { setError(t('manager.changePasswordPage.errPasswordMismatch')); return; }
    clearError();
    setLoading(true);
    try {
      await apiPost('/api/accounts/password-reset/confirm/', {
        phone: phone.replace(/\D/g, ''),
        code: otp.replace(/\D/g, ''),
        new_password: password,
      });
      addToast(t('manager.changePasswordPage.toastPasswordChanged'));
      setStep(4);
    } catch (err) {
      setError(err?.message || t('manager.changePasswordPage.errOtpExpired'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('manager.changePasswordPage.title')}</h1>
          <p className="page-header__sub">{t('manager.changePasswordPage.subtitle')}</p>
        </div>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => navigate('/manager/profile')}
        >
          {t('manager.changePasswordPage.backBtn')}
        </button>
      </header>

      <GlassCard style={{ maxWidth: '500px' }}>

        {step < 4 && <StepBar current={step} />}

        {/* Étape 1 — téléphone */}
        {step === 1 && (
          <>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              {t('manager.changePasswordPage.step1Hint')}
            </p>
            <div className="form-grid">
              <label className="field">
                <span>{t('manager.changePasswordPage.phoneLabel')}</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '')); clearError(); }}
                  placeholder={t('manager.changePasswordPage.phonePlaceholder')}
                  maxLength={8}
                  disabled={loading}
                  autoFocus
                />
              </label>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '-0.5rem 0 0' }}>
                {t('ui.phone.hint')}
              </p>
            </div>
            {error && <p className="otp-error" style={{ marginTop: '0.75rem' }}>{error}</p>}
            <div className="form-actions" style={{ marginTop: '1.25rem' }}>
              <button type="button" className="btn btn--primary" onClick={sendOtp} disabled={loading}>
                {loading ? t('manager.changePasswordPage.sending') : t('manager.changePasswordPage.sendOtpBtn')}
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => navigate('/manager/profile')} disabled={loading}>
                {t('manager.changePasswordPage.cancelBtn')}
              </button>
            </div>
          </>
        )}

        {/* Étape 2 — vérification OTP */}
        {step === 2 && (
          <>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              {t('manager.changePasswordPage.step2HintPre')} <strong>{phone}</strong>{t('manager.changePasswordPage.step2HintPost')}
            </p>
            <div className="form-grid">
              <label className="field">
                <span>{t('manager.changePasswordPage.otpLabel')}</span>
                <input
                  value={otp}
                  onChange={(e) => { setOtp(e.target.value.replace(/\D/g, '')); clearError(); }}
                  placeholder={t('manager.changePasswordPage.otpPlaceholder')}
                  maxLength={6}
                  inputMode="numeric"
                  disabled={loading}
                  autoFocus
                />
              </label>
            </div>
            {error && <p className="otp-error" style={{ marginTop: '0.75rem' }}>{error}</p>}

            <div style={{ marginTop: '0.75rem', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {countdown > 0 ? (
                <span>{t('ui.phone.resendIn')} <strong dir="ltr" style={{ color: 'var(--text-secondary)' }}>{fmt(countdown)}</strong></span>
              ) : (
                <button type="button" onClick={resendOtp} disabled={loading}
                  style={{ background: 'none', border: 'none', color: 'var(--brand-500,#465fff)', cursor: 'pointer', fontWeight: 600, fontSize: 'inherit', padding: 0, textDecoration: 'underline' }}>
                  {loading ? t('manager.changePasswordPage.sending') : t('manager.changePasswordPage.resendBtn')}
                </button>
              )}
            </div>

            <div className="form-actions" style={{ marginTop: '1.25rem' }}>
              <button type="button" className="btn btn--primary" onClick={verifyOtp} disabled={loading}>
                {loading ? t('ui.phone.verifying') : t('manager.changePasswordPage.verifyBtn')}
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => { setStep(1); setOtp(''); clearError(); }} disabled={loading}>
                <span className="dir-flip">←</span> {t('common.back')}
              </button>
            </div>
          </>
        )}

        {/* Étape 3 — nouveau mot de passe */}
        {step === 3 && (
          <>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              {t('manager.changePasswordPage.step3Hint')}
            </p>
            <div className="form-grid">
              <label className="field">
                <span>{t('manager.changePasswordPage.newPasswordLabel')}</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); clearError(); }}
                  placeholder={t('manager.changePasswordPage.newPasswordPlaceholder')}
                  disabled={loading}
                  autoFocus
                />
              </label>
              <label className="field">
                <span>{t('manager.changePasswordPage.confirmPasswordLabel')}</span>
                <input
                  type="password"
                  value={confirm}
                  onChange={(e) => { setConfirm(e.target.value); clearError(); }}
                  placeholder={t('manager.changePasswordPage.confirmPasswordPlaceholder')}
                  disabled={loading}
                />
              </label>
            </div>
            {error && <p className="otp-error" style={{ marginTop: '0.75rem' }}>{error}</p>}
            <div className="form-actions" style={{ marginTop: '1.25rem' }}>
              <button type="button" className="btn btn--primary" onClick={submitPassword} disabled={loading}>
                {loading ? t('manager.changePasswordPage.savingPassword') : t('manager.changePasswordPage.savePasswordBtn')}
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => navigate('/manager/profile')} disabled={loading}>
                {t('manager.changePasswordPage.cancelBtn')}
              </button>
            </div>
          </>
        )}

        {/* Succès */}
        {step === 4 && (
          <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
            <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>✅</div>
            <h2 style={{ marginBottom: '0.5rem' }}>{t('manager.changePasswordPage.successTitle')}</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
              {t('manager.changePasswordPage.successMsg')}
            </p>
            <button type="button" className="btn btn--primary" onClick={() => navigate('/manager/profile')}>
              {t('manager.changePasswordPage.backToProfileBtn')}
            </button>
          </div>
        )}

      </GlassCard>
    </div>
  );
}
