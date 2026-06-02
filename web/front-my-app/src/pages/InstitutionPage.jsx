import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMedrasty } from '../context/MedrastyContext';
import { useToast } from '../context/ToastContext';
import { validateInstitution } from '../utils/validation';
import StepIndicator from '../components/StepIndicator';
import GlassCard from '../components/GlassCard';

const STEPS = [
  { id: 1, title: 'Institution', desc: 'Informations générales' },
  { id: 2, title: 'Directeur', desc: 'Compte principal' },
  { id: 3, title: 'Récapitulatif', desc: 'Validation' },
];

const EMPTY_INST = {
  name: '',
  code: '',
  type: 'university',
  address: '',
  phone: '',
  logo: '',
  is_active: true,
};

const EMPTY_DIR = { name: '', phone: '', password: '' };
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

export default function InstitutionPage() {
  const navigate = useNavigate();
  const { institutions, addInstitution } = useMedrasty();
  const { addToast } = useToast();
  const [step, setStep] = useState(1);
  const [inst, setInst] = useState(EMPTY_INST);
  const [director, setDirector] = useState(EMPTY_DIR);
  const [errors, setErrors] = useState([]);
  const [logoPreview, setLogoPreview] = useState(null);
  const [logoError, setLogoError] = useState('');
  const fileRef = useRef(null);

  const handleLogoFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setLogoError('Format non supporté. Utilisez JPG, PNG ou WEBP.');
      return;
    }
    if (file.size > MAX_SIZE) {
      setLogoError('Le fichier dépasse 5 MB.');
      return;
    }
    setLogoError('');
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      setLogoPreview(dataUrl);
      setInst((prev) => ({ ...prev, logo: dataUrl }));
    };
    reader.readAsDataURL(file);
  };

  const removeLogo = () => {
    setLogoPreview(null);
    setInst((prev) => ({ ...prev, logo: '' }));
    setLogoError('');
    if (fileRef.current) fileRef.current.value = '';
  };

  const save = () => {
    const errs = validateInstitution(inst, director);
    if (errs.length) { setErrors(errs); return; }
    const codeExists = institutions.some(
      (i) => i.code.toLowerCase() === inst.code.trim().toLowerCase()
    );
    if (codeExists) { setErrors(['Ce code institution existe déjà.']); return; }
    addInstitution(inst, director);
    addToast('Institution enregistrée avec succès.');
    if (inst.type === 'school') navigate('/institutions');
    else navigate('/onboarding/departements');
  };

  return (
    <div className="page institution-page">
      <header className="page-header">
        <h1>Nouvelle institution</h1>
        <p className="page-header__sub">Création institution + directeur (transaction unique simulée).</p>
      </header>

      <div className="wizard-layout">
        <StepIndicator steps={STEPS} current={step} onStepClick={(n) => n < step && setStep(n)} />

        <GlassCard className="wizard-panel">
          {errors.length > 0 && (
            <ul className="error-list">
              {errors.map((e) => <li key={e}>{e}</li>)}
            </ul>
          )}

          {/* ——— Étape 1 ——— */}
          {step === 1 && (
            <>
              <h2>Données institution</h2>
              <div className="form-grid">
                <label className="field">
                  <span>Nom</span>
                  <input
                    value={inst.name}
                    onChange={(e) => setInst({ ...inst, name: e.target.value })}
                    placeholder="Nom complet"
                  />
                </label>
                <label className="field">
                  <span>Code</span>
                  <input
                    value={inst.code}
                    onChange={(e) => setInst({ ...inst, code: e.target.value })}
                    placeholder="ISCAE, LNN..."
                  />
                </label>
                <label className="field">
                  <span>Type</span>
                  <select value={inst.type} onChange={(e) => setInst({ ...inst, type: e.target.value })}>
                    <option value="university">Université</option>
                    <option value="school">École / Lycée</option>
                  </select>
                </label>
                <label className="field">
                  <span>Adresse</span>
                  <input
                    value={inst.address}
                    onChange={(e) => setInst({ ...inst, address: e.target.value })}
                    placeholder="Ville, quartier..."
                  />
                </label>
                <label className="field">
                  <span>Téléphone</span>
                  <input
                    value={inst.phone}
                    onChange={(e) => setInst({ ...inst, phone: e.target.value })}
                  />
                </label>
              </div>

              {/* Upload logo */}
              <div className="logo-upload-field">
                <span className="logo-upload-label">Logo de l&apos;institution</span>
                <div
                  className="logo-upload-zone"
                  onClick={() => fileRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && fileRef.current?.click()}
                >
                  {logoPreview ? (
                    <img src={logoPreview} alt="Aperçu logo" className="logo-upload-preview" />
                  ) : (
                    <div className="logo-upload-placeholder">
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <rect x="3" y="3" width="18" height="18" rx="2" />
                        <circle cx="8.5" cy="8.5" r="1.5" />
                        <polyline points="21 15 16 10 5 21" />
                      </svg>
                      <span>Cliquer pour uploader</span>
                    </div>
                  )}
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    onChange={handleLogoFile}
                    style={{ display: 'none' }}
                  />
                </div>
                <p className="logo-upload-hint">JPG, PNG ou WEBP — max 5 MB</p>
                {logoError && <p className="otp-error">{logoError}</p>}
                {logoPreview && (
                  <button type="button" className="btn btn--ghost btn--sm" style={{ marginTop: '0.5rem' }} onClick={removeLogo}>
                    Supprimer le logo
                  </button>
                )}
              </div>
            </>
          )}

          {/* ——— Étape 2 ——— */}
          {step === 2 && (
            <>
              <h2>Directeur principal</h2>
              <div className="form-grid">
                <label className="field">
                  <span>Nom</span>
                  <input
                    value={director.name}
                    onChange={(e) => setDirector({ ...director, name: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Téléphone (Mauritanie)</span>
                  <input
                    value={director.phone}
                    onChange={(e) => setDirector({ ...director, phone: e.target.value })}
                    placeholder="8 chiffres, commence par 2, 3 ou 4"
                  />
                </label>
                <label className="field">
                  <span>Mot de passe</span>
                  <input
                    type="password"
                    value={director.password}
                    onChange={(e) => setDirector({ ...director, password: e.target.value })}
                  />
                </label>
              </div>
            </>
          )}

          {/* ——— Étape 3 — Récapitulatif ——— */}
          {step === 3 && (
            <>
              <h2>Récapitulatif</h2>
              <dl className="recap-list">
                <dt>Institution</dt>
                <dd>
                  {logoPreview && (
                    <img src={logoPreview} alt="logo" className="recap-logo" />
                  )}
                  {inst.name} ({inst.code}) — {inst.type === 'university' ? 'Université' : 'École'}
                </dd>
                <dt>Adresse</dt>
                <dd>{inst.address || '—'}</dd>
                <dt>Directeur</dt>
                <dd>{director.name} — +222 {director.phone}</dd>
              </dl>
            </>
          )}

          <div className="wizard-actions">
            {step > 1 && (
              <button type="button" className="btn btn--ghost" onClick={() => setStep((s) => s - 1)}>
                Précédent
              </button>
            )}
            {step < 3 && (
              <button type="button" className="btn btn--primary" onClick={() => setStep((s) => s + 1)}>
                Suivant
              </button>
            )}
            {step === 3 && (
              <button type="button" className="btn btn--primary" onClick={save}>
                Enregistrer
              </button>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
