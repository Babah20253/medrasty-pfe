import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useMedrasty } from '../context/MedrastyContext';
import { useToast } from '../context/ToastContext';
import GlassCard from '../components/GlassCard';

export default function CyclesPage() {
  const { t } = useLanguage();
  const { addCycle } = useMedrasty();
  const { addToast } = useToast();
  const [form, setForm] = useState({ name: '', institution_type: 'university', order: 1 });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setLoading(true);
    try {
      await addCycle(form);
      addToast(t('cycles.added'));
      setForm({ name: '', institution_type: 'university', order: 1 });
    } catch (err) {
      addToast(err.message || t('cycles.addError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('cycles.title')}</h1>
          <p className="page-header__sub">{t('cycles.subtitle')}</p>
        </div>
        <Link to="/admin/academique-liste" className="btn btn--ghost btn--sm">
          {t('cycles.backLink')}
        </Link>
      </header>

      <GlassCard className="form-section">
        <form className="form-grid" onSubmit={submit}>
          <label className="field">
            <span>{t('common.name')}</span>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t('cycles.namePlaceholder')} required />
          </label>
          <label className="field">
            <span>{t('cycles.instType')}</span>
            <select value={form.institution_type} onChange={(e) => setForm({ ...form, institution_type: e.target.value })}>
              <option value="university">{t('cycles.typeUniversity')}</option>
              <option value="school">{t('cycles.typeSchool')}</option>
            </select>
          </label>
          <label className="field">
            <span>{t('common.order')}</span>
            <input type="number" min={1} value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} />
          </label>
          <div className="field field--actions">
            <button type="submit" className="btn btn--primary" disabled={loading}>
              {loading ? t('common.saving') : t('common.save')}
            </button>
          </div>
        </form>
      </GlassCard>
    </div>
  );
}
