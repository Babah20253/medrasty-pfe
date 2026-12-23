import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useManager } from '../../context/ManagerContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiGet, apiPost } from '../../utils/api';
import GlassCard from '../../components/GlassCard';

const INITIAL_FORM = {
  name: '',
  phone: '',
  password: '',
  scope_type: 'general',
  school_cycle: '',
  department_id: '',
  specialty_id: '',
};

const SCHOOL_CYCLES = ['primary', 'college', 'high_school'];

export default function DirectorCreateSecretairePage() {
  const { school } = useManager();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [specialties, setSpecialties] = useState([]);

  const isUniversity = school?.type === 'university';

  useEffect(() => {
    if (isUniversity) {
      apiGet('/api/academics/university-departments/').then((d) => setDepartments(Array.isArray(d) ? d : (d?.results || []))).catch(() => {});
      apiGet('/api/academics/department-specialties/').then((d) => setSpecialties(Array.isArray(d) ? d : (d?.results || []))).catch(() => {});
    }
  }, [isUniversity]);

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const validate = () => {
    if (!form.name.trim()) return t('manager.createSecretairePage.errName');
    if (!form.phone.trim()) return t('manager.createSecretairePage.errPhone');
    if (!form.password || form.password.length < 6) return t('manager.createSecretairePage.errPassword');
    if (form.scope_type === 'specialized') {
      if (!isUniversity && !form.school_cycle) return t('manager.createSecretairePage.errCycle');
      if (isUniversity && !form.department_id && !form.specialty_id) return t('manager.createSecretairePage.errScope');
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = validate();
    if (err) { addToast(err, 'error'); return; }

    setSaving(true);
    try {
      const body = {
        phone: form.phone.trim(),
        password: form.password,
        full_name: form.name.trim(),
        role: 'secretary',
        scope_type: form.scope_type,
      };
      if (form.scope_type === 'specialized') {
        if (!isUniversity && form.school_cycle) body.school_cycle = form.school_cycle;
        if (isUniversity && form.specialty_id) body.specialty_id = Number(form.specialty_id);
        else if (isUniversity && form.department_id) body.department_id = Number(form.department_id);
      }
      await apiPost('/api/accounts/users/', body);
      addToast(t('manager.createSecretairePage.successCreated'));
      navigate('/manager/secretaires');
    } catch (error) {
      addToast(error?.message || t('manager.createSecretairePage.errCreation'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('manager.createSecretairePage.title')}</h1>
          <p className="page-header__sub">{t('manager.createSecretairePage.subtitle')}</p>
        </div>
        <button type="button" className="btn btn--ghost" onClick={() => navigate('/manager/secretaires')}>
          {t('manager.createSecretairePage.backBtn')}
        </button>
      </header>

      <GlassCard className="form-card" style={{ maxWidth: '560px' }}>
        <form className="form-grid" onSubmit={handleSubmit}>
          <label className="field">
            <span>{t('manager.createSecretairePage.nameLabel')} <span style={{ color: 'var(--c-danger,red)' }}>*</span></span>
            <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder={t('manager.createSecretairePage.namePlaceholder')} autoFocus />
          </label>

          <label className="field">
            <span>{t('manager.createSecretairePage.phoneLabel')} <span style={{ color: 'var(--c-danger,red)' }}>*</span></span>
            <input type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder={t('manager.createSecretairePage.phonePlaceholder')} />
          </label>

          <label className="field">
            <span>{t('manager.createSecretairePage.passwordLabel')} <span style={{ color: 'var(--c-danger,red)' }}>*</span></span>
            <input type="password" value={form.password} onChange={(e) => set('password', e.target.value)} placeholder={t('manager.createSecretairePage.passwordPlaceholder')} />
          </label>

          {/* Scope */}
          <label className="field">
            <span>{t('manager.createSecretairePage.scopeLabel')}</span>
            <select value={form.scope_type} onChange={(e) => set('scope_type', e.target.value)} className="search-input">
              <option value="general">{t('manager.createSecretairePage.scopeGeneral')}</option>
              <option value="specialized">{t('manager.createSecretairePage.scopeSpecialized')}</option>
            </select>
          </label>

          {/* Scope helper text */}
          <p style={{ margin: '-0.25rem 0 0.5rem', fontSize: '0.8rem', color: 'var(--color-muted)', gridColumn: '1/-1' }}>
            {form.scope_type === 'general'
              ? t('manager.createSecretairePage.scopeGeneralDesc')
              : t('manager.createSecretairePage.scopeSpecializedDesc')}
          </p>

          {/* Specialized: school → cycle */}
          {form.scope_type === 'specialized' && !isUniversity && (
            <label className="field">
              <span>{t('manager.createSecretairePage.schoolCycleLabel')} <span style={{ color: 'var(--c-danger,red)' }}>*</span></span>
              <select value={form.school_cycle} onChange={(e) => set('school_cycle', e.target.value)} className="search-input">
                <option value="">— {t('manager.createSecretairePage.schoolCycleLabel')} —</option>
                {SCHOOL_CYCLES.map((c) => (
                  <option key={c} value={c}>{t(`manager.createSecretairePage.cycle_${c}`)}</option>
                ))}
              </select>
            </label>
          )}

          {/* Specialized: university → specialty (more precise) or department */}
          {form.scope_type === 'specialized' && isUniversity && (
            <>
              <label className="field">
                <span>{t('manager.createSecretairePage.specialtyLabel')}</span>
                <select value={form.specialty_id} onChange={(e) => { set('specialty_id', e.target.value); if (e.target.value) set('department_id', ''); }} className="search-input">
                  <option value="">— {t('manager.createSecretairePage.specialtyLabel')} —</option>
                  {specialties.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>{t('manager.createSecretairePage.departmentLabel')}</span>
                <select value={form.department_id} onChange={(e) => { set('department_id', e.target.value); if (e.target.value) set('specialty_id', ''); }} className="search-input" disabled={!!form.specialty_id}>
                  <option value="">— {t('manager.createSecretairePage.departmentLabel')} —</option>
                  {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </label>
              <p style={{ margin: '-0.25rem 0 0.5rem', fontSize: '0.79rem', color: 'var(--color-muted)', gridColumn: '1/-1' }}>
                {t('manager.createSecretairePage.scopeUnivHint')}
              </p>
            </>
          )}

          <div className="form-actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? t('manager.createSecretairePage.creating') : t('manager.createSecretairePage.createBtn')}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => navigate('/manager/secretaires')} disabled={saving}>
              {t('manager.createSecretairePage.cancelBtn')}
            </button>
          </div>
        </form>
      </GlassCard>
    </div>
  );
}
