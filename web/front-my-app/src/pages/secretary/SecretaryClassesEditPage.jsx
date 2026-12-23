import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSecretary } from '../../context/SecretaryContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import GlassCard from '../../components/GlassCard';

export default function SecretaryClassesEditPage() {
  const { id } = useParams();
  const { sections, updateSection } = useSecretary();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const section = sections.find((s) => String(s.id) === String(id));

  const [form, setForm] = useState({ name: '', capacity: '' });
  const [saving, setSaving] = useState(false);
  const set = (f, v) => setForm((p) => ({ ...p, [f]: v }));

  useEffect(() => {
    if (section) {
      setForm({ name: section.name || '', capacity: section.capacity ? String(section.capacity) : '' });
    }
  }, [section?.id]);

  if (!section) {
    return (
      <div className="page">
        <p style={{ color: 'var(--danger,#f04438)' }}>{t('secretary.classesEditPage.notFound')}</p>
        <button className="btn btn--ghost" onClick={() => navigate('/secretary/classes')}><span className="dir-flip">←</span> {t('common.back')}</button>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { addToast(t('secretary.classesEditPage.nameRequired'), 'error'); return; }
    setSaving(true);
    try {
      await updateSection(section.id, { name: form.name, capacity: form.capacity });
      addToast(t('secretary.classesEditPage.saved'));
      navigate('/secretary/classes');
    } catch (err) {
      addToast(err?.message || t('secretary.classesEditPage.saveError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('secretary.classesEditPage.title')}</h1>
          <p className="page-header__sub">{section.name}</p>
        </div>
        <button type="button" className="btn btn--ghost" onClick={() => navigate('/secretary/classes')}><span className="dir-flip">←</span> {t('common.back')}</button>
      </header>
      <GlassCard style={{ maxWidth: 520 }}>
        <form className="form-grid" onSubmit={handleSubmit}>
          <label className="field">
            <span>{t('secretary.classesEditPage.className')}</span>
            <input value={form.name} onChange={(e) => set('name', e.target.value)} autoFocus />
          </label>
          <label className="field">
            <span>{t('secretary.classesEditPage.capacity')}</span>
            <input type="number" min="1" value={form.capacity} onChange={(e) => set('capacity', e.target.value)} placeholder={t('secretary.classesEditPage.capacityPlaceholder')} />
          </label>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? t('common.saving') : t('secretary.classesEditPage.saveBtn')}</button>
            <button type="button" className="btn btn--ghost" onClick={() => navigate('/secretary/classes')} disabled={saving}>{t('common.cancel')}</button>
          </div>
        </form>
      </GlassCard>
    </div>
  );
}
