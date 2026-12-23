import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSecretary } from '../../context/SecretaryContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import GlassCard from '../../components/GlassCard';

export default function SecretaryPersonnelEditPage() {
  const { id } = useParams();
  const { teachers, supervisors, updateStaff, school } = useSecretary();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const allStaff = [...teachers, ...supervisors];
  const member = allStaff.find((m) => String(m.id) === String(id));

  const [form, setForm] = useState({ name: '', phone: '', role: 'teacher', password: '' });
  const [saving, setSaving] = useState(false);
  const set = (f, v) => setForm((p) => ({ ...p, [f]: v }));

  useEffect(() => {
    if (member) {
      setForm({ name: member.name || member.full_name || '', phone: member.phone || '', role: member.role || 'teacher', password: '' });
    }
  }, [member?.id]);

  if (!member) {
    return (
      <div className="page">
        <p style={{ color: 'var(--danger,#f04438)' }}>{t('secretary.personnelEditPage.memberNotFound')}</p>
        <button className="btn btn--ghost" onClick={() => navigate('/secretary/personnel')}><span className="dir-flip">←</span> {t('common.back')}</button>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim())  { addToast(t('secretary.personnelEditPage.nameRequired'), 'error'); return; }
    if (!form.phone.trim()) { addToast(t('secretary.personnelEditPage.phoneRequired'), 'error'); return; }
    if (form.password && form.password.length < 6) { addToast(t('secretary.personnelEditPage.passwordMinLength'), 'error'); return; }
    setSaving(true);
    try {
      await updateStaff(member.id, { ...form, password: form.password || undefined });
      addToast(t('secretary.personnelEditPage.saved'));
      navigate('/secretary/personnel');
    } catch (err) {
      addToast(err?.message || t('secretary.personnelEditPage.saveError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div><h1>{t('secretary.personnelEditPage.title')}</h1></div>
        <button type="button" className="btn btn--ghost" onClick={() => navigate('/secretary/personnel')}><span className="dir-flip">←</span> {t('common.back')}</button>
      </header>
      <GlassCard style={{ maxWidth: 520 }}>
        <form className="form-grid" onSubmit={handleSubmit}>
          <label className="field">
            <span>{t('secretary.personnelEditPage.fullName')}</span>
            <input value={form.name} onChange={(e) => set('name', e.target.value)} autoFocus />
          </label>
          <label className="field">
            <span>{t('secretary.personnelEditPage.phone')}</span>
            <input type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
          </label>
          <label className="field">
            <span>{t('secretary.personnelEditPage.newPassword')} <span style={{ fontWeight: 400, color: 'var(--text-muted,#6b7280)' }}>({t('secretary.personnelEditPage.leaveEmpty')})</span></span>
            <input type="password" value={form.password} onChange={(e) => set('password', e.target.value)} placeholder={t('secretary.personnelEditPage.passwordPlaceholder')} />
          </label>
          <label className="field">
            <span>{t('secretary.personnelEditPage.role')}</span>
            <select value={form.role} onChange={(e) => set('role', e.target.value)}>
              <option value="teacher">{t('secretary.personnelEditPage.roleTeacher')}</option>
              <option value="supervisor">{t('secretary.personnelEditPage.roleSupervisor')}</option>
            </select>
          </label>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? t('common.saving') : t('secretary.personnelEditPage.saveBtn')}</button>
            <button type="button" className="btn btn--ghost" onClick={() => navigate('/secretary/personnel')} disabled={saving}>{t('common.cancel')}</button>
          </div>
        </form>
      </GlassCard>
    </div>
  );
}
