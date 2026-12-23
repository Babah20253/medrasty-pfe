import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useMedrasty } from '../context/MedrastyContext';
import { useToast } from '../context/ToastContext';
import { apiPost, apiUpload } from '../utils/api';
import GlassCard from '../components/GlassCard';

const MAX_SIZE = 5 * 1024 * 1024;

function PasswordChangeSection({ directorPhone, addToast, t }) {
  const [step, setStep] = useState(0);
  const [phone, setPhone] = useState(directorPhone || '');
  const [otp, setOtp] = useState('');
  const [pw, setPw] = useState({ password: '', confirm: '' });
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const reset = () => {
    setStep(0);
    setOtp('');
    setPw({ password: '', confirm: '' });
    setErr('');
    setLoading(false);
  };

  const sendOtp = async () => {
    if (!phone.trim()) { setErr(t('editInst.otpErrPhone')); return; }
    setErr('');
    setLoading(true);
    try {
      await apiPost('/api/accounts/password-reset/request/', { phone: phone.trim() });
      setStep(2);
      addToast(t('editInst.otpSent'));
    } catch (e) {
      setErr(e.message || t('editInst.otpErrSend'));
    } finally {
      setLoading(false);
    }
  };

  const confirmReset = async () => {
    if (!otp.trim()) { setErr(t('editInst.otpErrCode')); return; }
    if (!pw.password || pw.password.length < 6) { setErr(t('editInst.otpErrMinChar')); return; }
    if (pw.password !== pw.confirm) { setErr(t('editInst.otpErrMatch')); return; }
    setErr('');
    setLoading(true);
    try {
      await apiPost('/api/accounts/password-reset/confirm/', {
        phone: phone.trim(),
        code: otp.trim(),
        new_password: pw.password,
      });
      setStep(4);
      addToast(t('editInst.otpSuccess'));
    } catch (e) {
      setErr(e.message || t('editInst.otpErrInvalid'));
    } finally {
      setLoading(false);
    }
  };

  if (step === 4) {
    return (
      <div className="otp-flow otp-flow--success">
        <p>{t('editInst.otpSuccessMsg')}</p>
        <button type="button" className="btn btn--ghost btn--sm" style={{ marginTop: '0.75rem' }} onClick={reset}>
          {t('common.close')}
        </button>
      </div>
    );
  }

  if (step === 0) {
    return (
      <button type="button" className="btn btn--primary" onClick={() => setStep(1)}>
        {t('editInst.changePassBtn')}
      </button>
    );
  }

  return (
    <div className="otp-flow">
      {step === 1 && (
        <>
          <span className="otp-step-label">{t('editInst.otpStep1Label')}</span>
          <label className="field">
            <span>{t('common.phone')}</span>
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
          <span className="otp-step-label">{t('editInst.otpStep2Label')}</span>
          <p className="otp-hint">{t('editInst.otpHint')} <strong>{phone}</strong></p>
          <div className="form-grid">
            <label className="field">
              <span>{t('editInst.otpCode')}</span>
              <input
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder={t('editInst.otpCodePlaceholder')}
                maxLength={6}
                inputMode="numeric"
                disabled={loading}
              />
            </label>
            <label className="field">
              <span>{t('editInst.otpNewPw')}</span>
              <input
                type="password"
                value={pw.password}
                onChange={(e) => setPw({ ...pw, password: e.target.value })}
                placeholder={t('editInst.otpNewPwPlaceholder')}
                disabled={loading}
              />
            </label>
            <label className="field">
              <span>{t('editInst.otpConfirm')}</span>
              <input
                type="password"
                value={pw.confirm}
                onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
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
            {loading ? t('editInst.otpSending') : t('editInst.otpSendBtn')}
          </button>
        )}
        {step === 2 && (
          <button type="button" className="btn btn--primary" onClick={confirmReset} disabled={loading}>
            {loading ? t('editInst.otpVerifying') : t('editInst.otpConfirm')}
          </button>
        )}
      </div>
    </div>
  );
}

export default function EditInstitutionPage() {
  const { t } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();
  const { institutions, updateInstitution } = useMedrasty();
  const { addToast } = useToast();
  const fileRef = useRef(null);

  const inst = institutions.find((i) => i.id === Number(id));

  const [form, setForm] = useState({
    name: inst?.name || '',
    code: inst?.code || '',
    address: inst?.address || '',
    phone: inst?.phone || '',
    logo: inst?.logo?.startsWith('data:') ? inst.logo : '',
    director_name: inst?.director_name || '',
    director_phone: inst?.director_phone || '',
  });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(
    inst?.image || (inst?.logo?.startsWith('data:') ? inst.logo : null)
  );

  /* Remplir le formulaire dès que l'institution est disponible (chargement async) */
  useEffect(() => {
    if (!inst) return;
    setForm({
      name: inst.name || '',
      code: inst.code || '',
      address: inst.address || '',
      phone: inst.phone || '',
      logo: inst.logo?.startsWith('data:') ? inst.logo : '',
      director_name: inst.director_name || '',
      director_phone: inst.director_phone || '',
    });
    setLogoPreview(inst.image || (inst.logo?.startsWith('data:') ? inst.logo : null));
  }, [inst?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [logoError, setLogoError] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState([]);

  if (!inst) {
    return (
      <div className="page">
        <p className="text-muted" style={{ padding: '2rem' }}>{t('editInst.notFound')}</p>
        <button type="button" className="btn btn--ghost" style={{ margin: '0 2rem' }} onClick={() => navigate('/admin/institutions')}>
          {t('editInst.backToList')}
        </button>
      </div>
    );
  }

  const handleLogoFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setLogoError(t('editInst.logoErrorFormat'));
      return;
    }
    if (file.size > MAX_SIZE) { setLogoError(t('editInst.logoErrorSize')); return; }
    setLogoError('');
    setLogoFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => {
      setLogoPreview(ev.target.result);
      setForm((prev) => ({ ...prev, logo: ev.target.result }));
    };
    reader.readAsDataURL(file);
  };

  const removeLogo = () => {
    setLogoPreview(null);
    setLogoFile(null);
    setForm((prev) => ({ ...prev, logo: '' }));
    setLogoError('');
    if (fileRef.current) fileRef.current.value = '';
  };

  const save = async () => {
    const errs = [];
    if (!form.name.trim()) errs.push(t('editInst.nameRequired'));
    if (!form.code.trim()) errs.push(t('editInst.codeRequired'));
    if (errs.length) { setErrors(errs); return; }
    setSaving(true);
    setErrors([]);
    try {
      await updateInstitution(Number(id), { ...form, director_id: inst?.director_id });

      if (logoFile) {
        const fd = new FormData();
        fd.append('logo', logoFile);
        try {
          await apiUpload(`/api/schools/${id}/logo/`, fd);
        } catch {
          // L'endpoint logo n'existe pas encore : le localStorage prend le relais
        }
      }

      addToast(t('editInst.saved'));
      navigate('/admin/institutions');
    } catch (err) {
      setErrors([err?.message || t('editInst.saveError')]);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page institution-page">
      <header className="page-header">
        <div>
          <h1>{t('editInst.title')}</h1>
          <p className="page-header__sub">
            {inst.type === 'university' ? '🎓 ' + t('common.university') : '🏫 ' + t('common.school')} — {inst.name}
          </p>
        </div>
        <button type="button" className="btn btn--ghost" onClick={() => navigate(`/admin/institution/${id}/documents`)}>
          {t('instDocuments.docsBtn')}
        </button>
      </header>

      <GlassCard className="wizard-panel">
        {errors.length > 0 && (
          <ul className="error-list">
            {errors.map((e) => <li key={e}>{e}</li>)}
          </ul>
        )}

        {/* ——— Informations institution ——— */}
        <h2>{t('editInst.generalInfo')}</h2>
        <div className="form-grid">
          <label className="field">
            <span>{t('common.name')}</span>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={t('editInst.namePlaceholder')}
            />
          </label>
          <label className="field">
            <span>{t('common.code')}</span>
            <input
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              placeholder={t('editInst.codePlaceholder')}
            />
          </label>
          <label className="field">
            <span>{t('common.address')}</span>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder={t('editInst.addressPlaceholder')}
            />
          </label>
          <label className="field">
            <span>{t('common.phone')}</span>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder={t('editInst.phonePlaceholder')}
            />
          </label>
        </div>

        {/* ——— Logo ——— */}
        <div className="logo-upload-field" style={{ marginTop: '1.5rem' }}>
          <span className="logo-upload-label">{t('editInst.logoLabel')}</span>
          <div
            className="logo-upload-zone"
            onClick={() => fileRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && fileRef.current?.click()}
          >
            {logoPreview ? (
              <img src={logoPreview} alt={t('editInst.logoPreviewAlt')} className="logo-upload-preview" />
            ) : (
              <div className="logo-upload-placeholder">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21 15 16 10 5 21" />
                </svg>
                <span>{t('editInst.logoClick')}</span>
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
          <p className="logo-upload-hint">{t('editInst.logoHint')}</p>
          {logoError && <p className="otp-error">{logoError}</p>}
          {logoPreview && (
            <button type="button" className="btn btn--ghost btn--sm" style={{ marginTop: '0.5rem' }} onClick={removeLogo}>
              {t('editInst.logoRemove')}
            </button>
          )}
        </div>

        {/* ——— Directeur ——— */}
        <h2 style={{ marginTop: '2rem' }}>{t('editInst.directorTitle')}</h2>
        <div className="form-grid">
          <label className="field">
            <span>{t('editInst.directorName')}</span>
            <input
              value={form.director_name}
              onChange={(e) => setForm({ ...form, director_name: e.target.value })}
              placeholder={t('editInst.directorNamePlaceholder')}
            />
          </label>
          <label className="field">
            <span>{t('editInst.directorPhone')}</span>
            <input
              value={form.director_phone}
              onChange={(e) => setForm({ ...form, director_phone: e.target.value })}
              placeholder={t('editInst.directorPhonePlaceholder')}
            />
          </label>
        </div>

        {/* ——— Mot de passe directeur ——— */}
        <h2 style={{ marginTop: '2rem' }}>{t('editInst.directorPassword')}</h2>
        <PasswordChangeSection directorPhone={form.director_phone} addToast={addToast} t={t} />

        {/* ——— Actions ——— */}
        <div className="wizard-actions" style={{ marginTop: '2rem' }}>
          <button type="button" className="btn btn--ghost" onClick={() => navigate(-1)}>
            {t('common.cancel')}
          </button>
          <button type="button" className="btn btn--primary" onClick={save} disabled={saving}>
            {saving ? t('common.saving') : t('editInst.saveChanges')}
          </button>
        </div>
      </GlassCard>
    </div>
  );
}
