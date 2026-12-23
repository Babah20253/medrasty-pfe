import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useMedrasty } from '../context/MedrastyContext';
import { useToast } from '../context/ToastContext';
import GlassCard from '../components/GlassCard';

export default function NiveauxPage() {
  const { t } = useLanguage();
  const { cycles, addLevel } = useMedrasty();
  const { addToast } = useToast();
  const [form, setForm] = useState({ cycle_id: '', name: '', order: 1 });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.cycle_id) return;
    setLoading(true);
    try {
      await addLevel(form);
      addToast(t('levels.added'));
      setForm({ cycle_id: '', name: '', order: 1 });
    } catch (err) {
      addToast(err.message || t('levels.addError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('levels.title')}</h1>
          <p className="page-header__sub">{t('levels.subtitle')}</p>
        </div>
        <Link to="/admin/academique-liste" className="btn btn--ghost btn--sm">
          {t('levels.backLink')}
        </Link>
      </header>

      <GlassCard className="form-section">
        <form className="form-grid" onSubmit={submit}>
          <label className="field">
            <span>{t('levels.cycleLabel')}</span>
            <select value={form.cycle_id} onChange={(e) => setForm({ ...form, cycle_id: e.target.value })} required>
              <option value="">{t('levels.cycleDefault')}</option>
              {cycles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.institution_type === 'university' ? t('levels.typeUniversity') : t('levels.typeSchool')})
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t('levels.levelName')}</span>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t('levels.levelPlaceholder')} required />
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
