import React, { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { THEME_KEY } from '../store/storageKeys';
import GlassCard from '../components/GlassCard';
import { getStoredUser, apiGet, apiPost, getCurrentUserId } from '../utils/api';

/* ——— Composant section ——— */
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
function PasswordSection({ addToast, currentPhone, t }) {
  const [step, setStep] = useState(0); // 0 idle | 1 phone | 2 otp+pw | 4 ok
  const [phone, setPhone] = useState(currentPhone || '');
  const [otp, setOtp] = useState('');
  const [pw, setPw] = useState({ password: '', confirm: '' });
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const reset = () => {
    setStep(0);
    setPhone(currentPhone || '');
    setOtp('');
    setPw({ password: '', confirm: '' });
    setErr('');
    setLoading(false);
  };

  const sendOtp = async () => {
    if (!phone.trim()) { setErr(t('settings.otpErrPhone')); return; }
    setErr('');
    setLoading(true);
    try {
      await apiPost('/api/accounts/password-reset/request/', { phone: phone.trim() });
      setStep(2);
      addToast(t('settings.otpSent'));
    } catch (e) {
      setErr(e.message || t('settings.otpErrSend'));
    } finally {
      setLoading(false);
    }
  };

  const confirmReset = async () => {
    if (!otp.trim()) { setErr(t('settings.otpErrCode')); return; }
    if (!pw.password || pw.password.length < 6) { setErr(t('settings.otpErrMinChar')); return; }
    if (pw.password !== pw.confirm) { setErr(t('settings.otpErrMatch')); return; }
    setErr('');
    setLoading(true);
    try {
      await apiPost('/api/accounts/password-reset/confirm/', {
        phone: phone.trim(),
        code: otp.trim(),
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
          {t('common.close')}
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
            <span>{t('settings.phone')}</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Ex : 22000000"
              disabled={loading}
            />
          </label>
        </>
      )}

      {step === 2 && (
        <>
          <span className="otp-step-label">{t('settings.otpStep2Label')}</span>
          <p className="otp-hint">{t('settings.otpHint')} <strong>{phone}</strong></p>
          <div className="form-grid">
            <label className="field">
              <span>{t('settings.otpCode')}</span>
              <input
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder={t('settings.otpCodePlaceholder')}
                maxLength={6}
                inputMode="numeric"
                disabled={loading}
              />
            </label>
            <label className="field">
              <span>{t('settings.otpNewPw')}</span>
              <input
                type="password"
                value={pw.password}
                onChange={(e) => setPw({ ...pw, password: e.target.value })}
                placeholder={t('settings.otpNewPwPlaceholder')}
                disabled={loading}
              />
            </label>
            <label className="field">
              <span>{t('settings.otpConfirmPw')}</span>
              <input
                type="password"
                value={pw.confirm}
                onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
                placeholder={t('settings.otpConfirmPwPlaceholder')}
                disabled={loading}
              />
            </label>
          </div>
        </>
      )}

      {err && <p className="otp-error">{err}</p>}

      <div className="wizard-actions">
        <button type="button" className="btn btn--ghost" onClick={reset} disabled={loading}>
          {t('common.cancel')}
        </button>
        {step === 1 && (
          <button type="button" className="btn btn--primary" onClick={sendOtp} disabled={loading}>
            {loading ? t('settings.otpSending') : t('settings.otpSendBtn')}
          </button>
        )}
        {step === 2 && (
          <button type="button" className="btn btn--primary" onClick={confirmReset} disabled={loading}>
            {loading ? t('settings.otpVerifying') : t('settings.otpConfirmBtn')}
          </button>
        )}
      </div>
    </div>
  );
}

/* ——— Page principale ——— */
export default function SuperAdminSettingsPage() {
  const { t, locale, setLocale } = useLanguage();
  const { addToast } = useToast();

  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || 'light');

  const storedUser = getStoredUser();
  const [accountInfo, setAccountInfo] = useState({
    phone: storedUser?.phone || '',
    role: t('settings.superAdmin'),
  });

  useEffect(() => {
    const userId = getCurrentUserId();
    if (!userId) return;
    apiGet(`/api/accounts/users/${userId}/`)
      .then((data) => {
        if (data) setAccountInfo({ phone: data.phone || '', role: t('settings.superAdmin') });
      })
      .catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const applyTheme = (themeVal) => {
    setTheme(themeVal);
    document.documentElement.setAttribute('data-theme', themeVal);
    localStorage.setItem(THEME_KEY, themeVal);
  };

  const THEME_OPTIONS = [
    { value: 'light', label: t('settings.themeLight'), icon: '☀️' },
    { value: 'dark',  label: t('settings.themeDark'),  icon: '🌙' },
  ];

  const LANG_OPTIONS = [
    { code: 'fr', label: 'Français' },
    { code: 'ar', label: 'العربية' },
  ];

  const PREF_OPTIONS = [
    { label: t('settings.prefNotifications'), desc: t('settings.prefNotificationsDesc'), active: true },
    { label: t('settings.prefAnimations'),    desc: t('settings.prefAnimationsDesc'),    active: true },
    { label: t('settings.prefGlobalSearch'),  desc: t('settings.prefGlobalSearchDesc'),  active: true },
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

        {/* A — Informations du compte */}
        <Section title={t('settings.accountTitle')} desc={t('settings.accountDesc')}>
          <dl className="profile-dl">
            <div className="profile-dl__row">
              <dt>{t('settings.phone')}</dt>
              <dd>{accountInfo.phone || '—'}</dd>
            </div>
            <div className="profile-dl__row">
              <dt>{t('profile.role')}</dt>
              <dd><span className="badge badge--ok">{accountInfo.role}</span></dd>
            </div>
          </dl>
        </Section>

        {/* B — Sécurité */}
        <Section title={t('settings.securityTitle')} desc={t('settings.securityDesc')}>
          <PasswordSection addToast={addToast} currentPhone={accountInfo.phone} t={t} />
        </Section>

        {/* C — Langue */}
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

        {/* D — Thème */}
        <Section title={t('settings.themeTitle')} desc={t('settings.themeDesc')}>
          <div className="settings-option-group">
            {THEME_OPTIONS.map(({ value, label, icon }) => (
              <button
                key={value}
                type="button"
                className={`settings-option-btn settings-option-btn--theme ${theme === value ? 'settings-option-btn--active' : ''}`}
                onClick={() => { applyTheme(value); addToast(`${t('settings.themeChanged')} ${label}`); }}
              >
                {icon} {label}
              </button>
            ))}
          </div>
        </Section>

        {/* E — Préférences générales */}
        <Section title={t('settings.prefsTitle')} desc={t('settings.prefsDesc')}>
          <div className="settings-pref-list">
            {PREF_OPTIONS.map(({ label, desc, active }) => (
              <div key={label} className="settings-pref-row">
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
