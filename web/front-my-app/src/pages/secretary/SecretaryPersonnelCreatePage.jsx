import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSecretary } from '../../context/SecretaryContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import GlassCard from '../../components/GlassCard';

export default function SecretaryPersonnelCreatePage() {
  const { addStaff, school } = useSecretary();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const isUniversity = school?.type === 'university';

  const [form, setForm] = useState({ name: '', phone: '', password: '', role: 'teacher' });
  const [saving, setSaving] = useState(false);
  const set = (f, v) => setForm((p) => ({ ...p, [f]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { addToast(t('secretary.personnelCreatePage.nameRequired'), 'error'); return; }
    if (!form.phone.trim()) { addToast(t('secretary.personnelCreatePage.phoneRequired'), 'error'); return; }
    if (!form.password || form.password.length < 6) { addToast(t('secretary.personnelCreatePage.passwordMinLength'), 'error'); return; }
    setSaving(true);
    try {
      await addStaff(form);
      addToast(t('secretary.personnelCreatePage.added'));
      navigate('/secretary/personnel');
    } catch (err) {
      addToast(err?.message || t('secretary.personnelCreatePage.addError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div><h1>{t('secretary.personnelCreatePage.title')}</h1></div>
        <button type="button" className="btn btn--ghost" onClick={() => navigate('/secretary/personnel')}><span className="dir-flip">←</span> {t('common.back')}</button>
      </header>
      <GlassCard style={{ maxWidth: 520 }}>
        <form className="form-grid" onSubmit={handleSubmit}>
          <label className="field">
            <span>{t('secretary.personnelCreatePage.fullName')}</span>
            <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder={t('secretary.personnelCreatePage.fullNamePlaceholder')} autoFocus />
          </label>
          <label className="field">
            <span>{t('secretary.personnelCreatePage.phone')}</span>
            <input type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder={t('secretary.personnelCreatePage.phonePlaceholder')} />
          </label>
          <label className="field">
            <span>{t('secretary.personnelCreatePage.password')}</span>
            <input type="password" value={form.password} onChange={(e) => set('password', e.target.value)} placeholder={t('secretary.personnelCreatePage.passwordPlaceholder')} />
          </label>
          <label className="field">
            <span>{t('secretary.personnelCreatePage.role')}</span>
            <select value={form.role} onChange={(e) => set('role', e.target.value)}>
              <option value="teacher">{t('secretary.personnelCreatePage.roleTeacher')}</option>
              <option value="supervisor">{t('secretary.personnelCreatePage.roleSupervisor')}</option>
            </select>
          </label>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? t('common.saving') : t('secretary.personnelCreatePage.createBtn')}</button>
            <button type="button" className="btn btn--ghost" onClick={() => navigate('/secretary/personnel')} disabled={saving}>{t('common.cancel')}</button>
          </div>
        </form>
      </GlassCard>
    </div>
  );
}
