import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useMedrasty } from '../context/MedrastyContext';
import { useToast } from '../context/ToastContext';
import { validateInstitution } from '../utils/validation';
import StepIndicator from '../components/StepIndicator';
import GlassCard from '../components/GlassCard';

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
  const { t } = useLanguage();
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

  const STEPS = [
    { id: 1, title: t('createInst.step1Title'), desc: t('createInst.step1Desc') },
    { id: 2, title: t('createInst.step2Title'), desc: t('createInst.step2Desc') },
    { id: 3, title: t('createInst.step3Title'), desc: t('createInst.step3Desc') },
  ];

  const handleLogoFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setLogoError(t('createInst.logoErrorFormat'));
      return;
    }
    if (file.size > MAX_SIZE) {
      setLogoError(t('createInst.logoErrorSize'));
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

  const [saving, setSaving] = React.useState(false);

  const save = async () => {
    const errs = validateInstitution(inst, director);
    if (errs.length) { setErrors(errs); return; }
    const codeExists = institutions.some(
      (i) => i.code.toLowerCase() === inst.code.trim().toLowerCase()
    );
    if (codeExists) { setErrors([t('createInst.codeExists')]); return; }
    setSaving(true);
    setErrors([]);
    try {
      await addInstitution(inst, director);
      addToast(t('createInst.saved'));
      if (inst.type === 'school') navigate('/admin/institutions');
      else navigate('/admin/onboarding/departements');
    } catch (err) {
      setErrors([err?.message || t('createInst.saveError')]);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page institution-page">
      <header className="page-header">
        <h1>{t('createInst.title')}</h1>
        <p className="page-header__sub">{t('createInst.subtitle')}</p>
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
              <h2>{t('createInst.instData')}</h2>
              <div className="form-grid">
                <label className="field">
                  <span>{t('common.name')}</span>
                  <input
                    value={inst.name}
                    onChange={(e) => setInst({ ...inst, name: e.target.value })}
                    placeholder={t('createInst.namePlaceholder')}
                  />
                </label>
                <label className="field">
                  <span>{t('common.code')}</span>
                  <input
                    value={inst.code}
                    onChange={(e) => setInst({ ...inst, code: e.target.value })}
                    placeholder={t('createInst.codePlaceholder')}
                  />
                </label>
                <label className="field">
                  <span>{t('common.type')}</span>
                  <select value={inst.type} onChange={(e) => setInst({ ...inst, type: e.target.value })}>
                    <option value="university">{t('createInst.typeUniversity')}</option>
                    <option value="school">{t('createInst.typeSchool')}</option>
                  </select>
                </label>
                <label className="field">
                  <span>{t('common.address')}</span>
                  <input
                    value={inst.address}
                    onChange={(e) => setInst({ ...inst, address: e.target.value })}
                    placeholder={t('createInst.addressPlaceholder')}
                  />
                </label>
                <label className="field">
                  <span>{t('common.phone')}</span>
                  <input
                    value={inst.phone}
                    onChange={(e) => setInst({ ...inst, phone: e.target.value })}
                  />
                </label>
              </div>

              {/* Upload logo */}
              <div className="logo-upload-field">
                <span className="logo-upload-label">{t('createInst.logoLabel')}</span>
                <div
                  className="logo-upload-zone"
                  onClick={() => fileRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && fileRef.current?.click()}
                >
                  {logoPreview ? (
                    <img src={logoPreview} alt={t('createInst.logoPreviewAlt')} className="logo-upload-preview" />
                  ) : (
                    <div className="logo-upload-placeholder">
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <rect x="3" y="3" width="18" height="18" rx="2" />
                        <circle cx="8.5" cy="8.5" r="1.5" />
                        <polyline points="21 15 16 10 5 21" />
                      </svg>
                      <span>{t('createInst.logoClick')}</span>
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
                <p className="logo-upload-hint">{t('createInst.logoHint')}</p>
                {logoError && <p className="otp-error">{logoError}</p>}
                {logoPreview && (
                  <button type="button" className="btn btn--ghost btn--sm" style={{ marginTop: '0.5rem' }} onClick={removeLogo}>
                    {t('createInst.logoRemove')}
                  </button>
                )}
              </div>
            </>
          )}

          {/* ——— Étape 2 ——— */}
          {step === 2 && (
            <>
              <h2>{t('createInst.directorTitle')}</h2>
              <div className="form-grid">
                <label className="field">
                  <span>{t('common.name')}</span>
                  <input
                    value={director.name}
                    onChange={(e) => setDirector({ ...director, name: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>{t('common.phone')} (Mauritanie)</span>
                  <input
                    value={director.phone}
                    onChange={(e) => setDirector({ ...director, phone: e.target.value })}
                    placeholder={t('createInst.dirPhonePlaceholder')}
                  />
                </label>
                <label className="field">
                  <span>{t('createInst.password')}</span>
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
              <h2>{t('createInst.summaryTitle')}</h2>
              <dl className="recap-list">
                <dt>{t('createInst.summaryInst')}</dt>
                <dd>
                  {logoPreview && (
                    <img src={logoPreview} alt="logo" className="recap-logo" />
                  )}
                  {inst.name} ({inst.code}) — {inst.type === 'university' ? t('createInst.typeUniversity') : t('common.school')}
                </dd>
                <dt>{t('createInst.summaryAddress')}</dt>
                <dd>{inst.address || '—'}</dd>
                <dt>{t('createInst.summaryDirector')}</dt>
                <dd>{director.name} — +222 {director.phone}</dd>
              </dl>
            </>
          )}

          <div className="wizard-actions">
            {step > 1 && (
              <button type="button" className="btn btn--ghost" onClick={() => setStep((s) => s - 1)}>
                {t('common.previous')}
              </button>
            )}
            {step < 3 && (
              <button type="button" className="btn btn--primary" onClick={() => setStep((s) => s + 1)}>
                {t('common.next')}
              </button>
            )}
            {step === 3 && (
              <button type="button" className="btn btn--primary" onClick={save} disabled={saving}>
                {saving ? t('common.saving') : t('common.save')}
              </button>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
