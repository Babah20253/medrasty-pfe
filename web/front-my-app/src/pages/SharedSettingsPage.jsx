import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { THEME_KEY } from '../store/storageKeys';
import GlassCard from '../components/GlassCard';
import { getStoredUser, apiPost } from '../utils/api';

function validatePhone(raw, t) {
  const p = String(raw).replace(/\D/g, '');
  if (p.length !== 8) return t('settings.otpErrPhoneDigits');
  if (!['2', '3', '4'].includes(p[0])) return t('settings.otpErrPhoneFormat');
  return null;
}

const RESEND_DELAY = 60;
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function Section({ title, desc, children }) {
  return (
    <GlassCard>
      <h2 className="settings-section-title">{title}</h2>
      {desc && <p className="settings-section-desc">{desc}</p>}
      {children}
    </GlassCard>
  );
}

/* ——— Flux changement de mot de passe via API OTP ——— */
function PasswordSection({ addToast, t }) {
  const storedUser = getStoredUser();
  const [step, setStep] = useState(0); // 0 idle | 1 phone | 2 otp | 3 new password | 4 ok
  const [phone, setPhone] = useState(storedUser?.phone || '');
  const [otp, setOtp] = useState('');
  const [pw, setPw] = useState({ password: '', confirm: '' });
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const timerRef = useRef(null);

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

  const reset = () => {
    setStep(0);
    setPhone(storedUser?.phone || '');
    setOtp('');
    setPw({ password: '', confirm: '' });
    setErr('');
    setLoading(false);
    if (timerRef.current) clearInterval(timerRef.current);
    setCountdown(0);
  };

  const sendOtp = async () => {
    const phoneErr = validatePhone(phone, t);
    if (phoneErr) { setErr(phoneErr); return; }
    setErr('');
    setLoading(true);
    try {
      await apiPost('/api/accounts/password-reset/request/', { phone: phone.replace(/\D/g, '') });
      setStep(2);
      startTimer();
      addToast(t('settings.otpSent'));
    } catch (e) {
      setErr(e.message || t('settings.otpErrSend'));
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    if (countdown > 0 || loading) return;
    setErr('');
    setLoading(true);
    try {
      await apiPost('/api/accounts/password-reset/request/', { phone: phone.replace(/\D/g, '') });
      startTimer();
      setOtp('');
      addToast(t('settings.otpSent'));
    } catch (e) {
      setErr(e.message || t('settings.otpErrSend'));
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    const code = otp.replace(/\D/g, '');
    if (code.length !== 6) { setErr(t('settings.otpErrCode6')); return; }
    setErr('');
    setLoading(true);
    try {
      await apiPost('/api/accounts/password-reset/verify-otp/', { phone: phone.replace(/\D/g, ''), code });
      setStep(3);
    } catch (e) {
      setErr(e.message || t('settings.otpErrInvalid'));
    } finally {
      setLoading(false);
    }
  };

  const confirmReset = async () => {
    if (!pw.password || pw.password.length < 6) { setErr(t('settings.otpErrMinChar')); return; }
    if (pw.password !== pw.confirm) { setErr(t('settings.otpErrMatch')); return; }
    setErr('');
    setLoading(true);
    try {
      await apiPost('/api/accounts/password-reset/confirm/', {
        phone: phone.replace(/\D/g, ''),
        code: otp.replace(/\D/g, ''),
        new_password: pw.password,
      });
      setStep(4);
      addToast(t('settings.otpSuccess'));
    } catch (e) {
      setErr(e.message || t('settings.otpErrInvalid'));
    } finally {
      setLoading(false);
    }
  };

  if (step === 4) {
    return (
      <div className="otp-flow otp-flow--success">
        <p>{t('settings.otpSuccessMsg')}</p>
        <button type="button" className="btn btn--ghost btn--sm" style={{ marginTop: '0.75rem' }} onClick={reset}>
          {t('settings.otpSuccessClose')}
        </button>
      </div>
    );
  }

  if (step === 0) {
    return (
      <button type="button" className="btn btn--primary" onClick={() => setStep(1)}>
        {t('settings.changePassBtn')}
      </button>
    );
  }

  return (
    <div className="otp-flow">
      {step === 1 && (
        <>
          <span className="otp-step-label">{t('settings.otpStep1Label')}</span>
          <label className="field">
            <span>{t('common.phone')}</span>
            <input
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '')); setErr(''); }}
              placeholder="ex : 22000000"
              maxLength={8}
              disabled={loading}
            />
          </label>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '0.25rem 0 0' }}>
            {t('settings.otpPhoneHint')}
          </p>
        </>
      )}

      {step === 2 && (
        <>
          <span className="otp-step-label">{t('settings.otpStep2Label')}</span>
          <p className="otp-hint">{t('settings.otpHint')} <strong>{phone}</strong></p>
          <div className="form-grid">
            <label className="field">
              <span>{t('settings.otpCodeLabel')}</span>
              <input
                value={otp}
                onChange={(e) => { setOtp(e.target.value.replace(/\D/g, '')); setErr(''); }}
                placeholder="000000"
                maxLength={6}
                inputMode="numeric"
                disabled={loading}
                autoFocus
              />
            </label>
          </div>

          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            {countdown > 0 ? (
              <span>{t('settings.otpResendIn')} <strong style={{ color: 'var(--brand-500,#465fff)' }}>{fmt(countdown)}</strong></span>
            ) : (
              <button type="button" onClick={resendOtp} disabled={loading}
                style={{ background: 'none', border: 'none', color: 'var(--brand-500,#465fff)', cursor: 'pointer', fontWeight: 600, fontSize: 'inherit', padding: 0, textDecoration: 'underline' }}>
                {loading ? t('settings.otpSending') : t('settings.otpResend')}
              </button>
            )}
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <span className="otp-step-label">{t('settings.otpStep3Label')}</span>
          <div className="form-grid">
            <label className="field">
              <span>{t('settings.otpNewPw')}</span>
              <input
                type="password"
                value={pw.password}
                onChange={(e) => { setPw({ ...pw, password: e.target.value }); setErr(''); }}
                placeholder={t('settings.otpNewPwPlaceholder')}
                disabled={loading}
                autoFocus
              />
            </label>
            <label className="field">
              <span>{t('settings.otpConfirmPw')}</span>
              <input
                type="password"
                value={pw.confirm}
                onChange={(e) => { setPw({ ...pw, confirm: e.target.value }); setErr(''); }}
                placeholder={t('settings.otpConfirmPwPlaceholder')}
                disabled={loading}
              />
            </label>
          </div>
        </>
      )}

      {err && <p className="otp-error">{err}</p>}

      <div className="wizard-actions">
        <button type="button" className="btn btn--ghost" onClick={reset} disabled={loading}>{t('common.cancel')}</button>
        {step === 1 && (
          <button type="button" className="btn btn--primary" onClick={sendOtp} disabled={loading}>
            {loading ? t('settings.otpSending') : t('settings.otpSendBtn')}
          </button>
        )}
        {step === 2 && (
          <button type="button" className="btn btn--primary" onClick={verifyOtp} disabled={loading}>
            {loading ? t('settings.otpVerifying') : t('settings.otpConfirmBtn')}
          </button>
        )}
        {step === 3 && (
          <button type="button" className="btn btn--primary" onClick={confirmReset} disabled={loading}>
            {loading ? t('settings.otpSaving') : t('settings.otpSaveBtn')}
          </button>
        )}
      </div>
    </div>
  );
}

export default function SharedSettingsPage() {
  const { locale, setLocale, t } = useLanguage();
  const { addToast } = useToast();
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || 'light');

  const applyTheme = (val, label) => {
    setTheme(val);
    document.documentElement.setAttribute('data-theme', val);
    localStorage.setItem(THEME_KEY, val);
    addToast(`${t('settings.themeChanged')} ${label}`);
  };

  const LANG_OPTIONS = [
    { code: 'fr', label: 'Français' },
    { code: 'ar', label: 'العربية' },
  ];

  const THEME_OPTIONS = [
    { value: 'light', label: t('settings.themeLight'), icon: '☀️' },
    { value: 'dark',  label: t('settings.themeDark'),  icon: '🌙' },
  ];

  const PREF_LIST = [
    { key: 'notifications', label: t('settings.prefNotifications'), desc: t('settings.prefNotificationsDesc'), active: true },
    { key: 'animations',    label: t('settings.prefAnimations'),    desc: t('settings.prefAnimationsDesc'),    active: true },
    { key: 'search',        label: t('settings.prefGlobalSearch'),  desc: t('settings.prefGlobalSearchDesc'),  active: true },
  ];

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('settings.title')}</h1>
          <p className="page-header__sub">{t('settings.subtitle')}</p>
        </div>
      </header>

      <div className="settings-grid">
        <Section title={t('settings.securityTitle')} desc={t('settings.securityDesc')}>
          <PasswordSection addToast={addToast} t={t} />
        </Section>

        <Section title={t('settings.langTitle')} desc={t('settings.langDesc')}>
          <div className="settings-option-group">
            {LANG_OPTIONS.map(({ code, label }) => (
              <button
                key={code}
                type="button"
                className={`settings-option-btn ${locale === code ? 'settings-option-btn--active' : ''}`}
                onClick={() => { setLocale(code); addToast(`${t('settings.langChanged')} ${label}`); }}
              >
                {label}
              </button>
            ))}
          </div>
        </Section>

        <Section title={t('settings.themeTitle')} desc={t('settings.themeDesc')}>
          <div className="settings-option-group">
            {THEME_OPTIONS.map(({ value, label, icon }) => (
              <button
                key={value}
                type="button"
                className={`settings-option-btn settings-option-btn--theme ${theme === value ? 'settings-option-btn--active' : ''}`}
                onClick={() => applyTheme(value, label)}
              >
                {icon} {label}
              </button>
            ))}
          </div>
        </Section>

        <Section title={t('settings.prefsTitle')} desc={t('settings.prefsDesc')}>
          <div className="settings-pref-list">
            {PREF_LIST.map(({ key, label, desc, active }) => (
              <div key={key} className="settings-pref-row">
                <div>
                  <strong>{label}</strong>
                  <p>{desc}</p>
                </div>
                <span className={`badge ${active ? 'badge--ok' : 'badge--off'}`}>
                  {active ? t('settings.prefEnabled') : t('settings.prefDisabled')}
                </span>
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}
