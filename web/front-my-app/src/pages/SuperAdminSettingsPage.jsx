import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { THEME_KEY } from '../store/storageKeys';
import GlassCard from '../components/GlassCard';

const PROFILE_KEY = 'medrasty_admin_profile';
const DEMO_OTP = '1234';

const loadProfile = () => {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return { name: 'Admin Medrasty', phone: '' };
};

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

/* ——— Flux OTP ——— */
function PasswordSection({ addToast }) {
  const [step, setStep] = useState(0); // 0 idle | 1 phone | 2 otp | 3 newpw | 4 ok
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [pw, setPw] = useState({ password: '', confirm: '' });
  const [err, setErr] = useState('');

  const reset = () => { setStep(0); setPhone(''); setOtp(''); setPw({ password: '', confirm: '' }); setErr(''); };

  const sendOtp = () => {
    if (!phone.trim()) { setErr('Saisissez votre numéro de téléphone.'); return; }
    setErr('');
    setStep(2);
    addToast('Code OTP envoyé — démo : 1234');
  };

  const verifyOtp = () => {
    if (otp !== DEMO_OTP) { setErr('Code OTP incorrect. (démo : 1234)'); return; }
    setErr('');
    setStep(3);
  };

  const savePassword = () => {
    if (!pw.password || pw.password.length < 6) { setErr('Minimum 6 caractères.'); return; }
    if (pw.password !== pw.confirm) { setErr('Les mots de passe ne correspondent pas.'); return; }
    setErr('');
    setStep(4);
    addToast('Mot de passe modifié avec succès.');
  };

  if (step === 4) {
    return (
      <div className="otp-flow otp-flow--success">
        <p>Mot de passe modifié avec succès.</p>
        <button type="button" className="btn btn--ghost btn--sm" style={{ marginTop: '0.75rem' }} onClick={reset}>
          Fermer
        </button>
      </div>
    );
  }

  if (step === 0) {
    return (
      <button type="button" className="btn btn--primary" onClick={() => setStep(1)}>
        Changer le mot de passe
      </button>
    );
  }

  return (
    <div className="otp-flow">
      {step === 1 && (
        <>
          <span className="otp-step-label">Étape 1 — Numéro de téléphone</span>
          <label className="field">
            <span>Téléphone</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+222 XXXXXXXX" />
          </label>
        </>
      )}
      {step === 2 && (
        <>
          <span className="otp-step-label">Étape 2 — Code OTP</span>
          <p className="otp-hint">Un code a été envoyé au {phone}</p>
          <label className="field">
            <span>Code OTP</span>
            <input
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="4 chiffres"
              maxLength={6}
              inputMode="numeric"
            />
          </label>
        </>
      )}
      {step === 3 && (
        <>
          <span className="otp-step-label">Étape 3 — Nouveau mot de passe</span>
          <div className="form-grid">
            <label className="field">
              <span>Nouveau mot de passe</span>
              <input
                type="password"
                value={pw.password}
                onChange={(e) => setPw({ ...pw, password: e.target.value })}
                placeholder="Minimum 6 caractères"
              />
            </label>
            <label className="field">
              <span>Confirmer</span>
              <input
                type="password"
                value={pw.confirm}
                onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
                placeholder="Répéter le mot de passe"
              />
            </label>
          </div>
        </>
      )}

      {err && <p className="otp-error">{err}</p>}

      <div className="wizard-actions">
        <button type="button" className="btn btn--ghost" onClick={reset}>Annuler</button>
        {step === 1 && <button type="button" className="btn btn--primary" onClick={sendOtp}>Envoyer le code</button>}
        {step === 2 && <button type="button" className="btn btn--primary" onClick={verifyOtp}>Vérifier</button>}
        {step === 3 && <button type="button" className="btn btn--primary" onClick={savePassword}>Enregistrer</button>}
      </div>
    </div>
  );
}

/* ——— Page principale ——— */
export default function SuperAdminSettingsPage() {
  const { locale, setLocale } = useLanguage();
  const { addToast } = useToast();

  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || 'light');

  /* Profil */
  const [profile, setProfile] = useState(loadProfile);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState(profile);
  const [profileErr, setProfileErr] = useState({});

  const applyTheme = (t) => {
    setTheme(t);
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem(THEME_KEY, t);
  };

  const saveProfile = () => {
    const e = {};
    if (!profileForm.name.trim()) e.name = 'Le nom est requis.';
    if (Object.keys(e).length) { setProfileErr(e); return; }
    const updated = { ...profile, name: profileForm.name.trim(), phone: profileForm.phone.trim() };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(updated));
    setProfile(updated);
    setEditingProfile(false);
    setProfileErr({});
    addToast('Informations mises à jour.');
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Paramètres</h1>
          <p className="page-header__sub">Gérez vos préférences et la sécurité de votre compte.</p>
        </div>
      </header>

      <div className="settings-grid">

        {/* A — Informations personnelles */}
        <Section
          title="Informations personnelles"
          desc="Modifiez votre nom et votre numéro de téléphone."
        >
          {editingProfile ? (
            <>
              <div className="form-grid">
                <label className="field">
                  <span>Nom complet</span>
                  <input
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  />
                  {profileErr.name && <span className="field-error">{profileErr.name}</span>}
                </label>
                <label className="field">
                  <span>Téléphone</span>
                  <input
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    placeholder="+222 XXXXXXXX"
                  />
                </label>
              </div>
              <div className="wizard-actions" style={{ marginTop: '1rem' }}>
                <button type="button" className="btn btn--ghost" onClick={() => { setEditingProfile(false); setProfileErr({}); }}>
                  Annuler
                </button>
                <button type="button" className="btn btn--primary" onClick={saveProfile}>
                  Enregistrer
                </button>
              </div>
            </>
          ) : (
            <>
              <dl className="profile-dl">
                <div className="profile-dl__row">
                  <dt>Nom</dt>
                  <dd>{profile.name || '—'}</dd>
                </div>
                <div className="profile-dl__row">
                  <dt>Téléphone</dt>
                  <dd>{profile.phone || '—'}</dd>
                </div>
              </dl>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                style={{ marginTop: '1rem' }}
                onClick={() => { setProfileForm(profile); setEditingProfile(true); }}
              >
                Modifier
              </button>
            </>
          )}
        </Section>

        {/* B — Sécurité */}
        <Section
          title="Sécurité"
          desc="Changez votre mot de passe via un code OTP envoyé sur votre téléphone."
        >
          <PasswordSection addToast={addToast} />
        </Section>

        {/* C — Langue */}
        <Section
          title="Langue"
          desc="Choisissez la langue d'affichage de l'interface."
        >
          <div className="settings-option-group">
            {[
              { code: 'fr', label: 'Français' },
              { code: 'ar', label: 'العربية' },
            ].map(({ code, label }) => (
              <button
                key={code}
                type="button"
                className={`settings-option-btn ${locale === code ? 'settings-option-btn--active' : ''}`}
                onClick={() => { setLocale(code); addToast(`Langue changée : ${label}`); }}
              >
                {label}
              </button>
            ))}
          </div>
        </Section>

        {/* D — Thème */}
        <Section
          title="Thème"
          desc="Choisissez l'apparence de l'interface."
        >
          <div className="settings-option-group">
            {[
              { value: 'light', label: 'Clair', icon: '☀️' },
              { value: 'dark',  label: 'Sombre', icon: '🌙' },
            ].map(({ value, label, icon }) => (
              <button
                key={value}
                type="button"
                className={`settings-option-btn settings-option-btn--theme ${theme === value ? 'settings-option-btn--active' : ''}`}
                onClick={() => { applyTheme(value); addToast(`Thème : ${label}`); }}
              >
                {icon} {label}
              </button>
            ))}
          </div>
        </Section>

        {/* E — Préférences générales */}
        <Section
          title="Préférences générales"
          desc="Options supplémentaires de comportement de l'interface."
        >
          <div className="settings-pref-list">
            {[
              { label: 'Notifications', desc: 'Afficher les alertes système dans la barre de navigation.', active: true },
              { label: 'Animations', desc: 'Activer les transitions et animations de l\'interface.', active: true },
              { label: 'Recherche globale', desc: 'Activer le raccourci ⌘K pour la recherche rapide.', active: true },
            ].map(({ label, desc, active }) => (
              <div key={label} className="settings-pref-row">
                <div>
                  <strong>{label}</strong>
                  <p>{desc}</p>
                </div>
                <span className={`badge ${active ? 'badge--ok' : 'badge--off'}`}>
                  {active ? 'Activé' : 'Désactivé'}
                </span>
              </div>
            ))}
          </div>
        </Section>

      </div>
    </div>
  );
}
