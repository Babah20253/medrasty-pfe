import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useMedrasty } from '../context/MedrastyContext';
import { useToast } from '../context/ToastContext';
import GlassCard from '../components/GlassCard';

export default function PeriodesPage() {
  const { t } = useLanguage();
  const { cycles, levels, addPeriod } = useMedrasty();
  const { addToast } = useToast();
  const [form, setForm] = useState({ cycle_id: '', level_id: '', name: '', type: 'semester', order: 1 });
  const [loading, setLoading] = useState(false);

  /* Seuls les cycles université — les périodes école sont créées automatiquement */
  const universityCycles = useMemo(() => cycles.filter((c) => c.institution_type === 'university'), [cycles]);

  const filteredLevels = useMemo(() => {
    if (!form.cycle_id) return [];
    return levels.filter((l) => l.cycle_id === Number(form.cycle_id));
  }, [levels, form.cycle_id]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.level_id) return;
    setLoading(true);
    try {
      await addPeriod(form);
      addToast(t('periods.added'));
      setForm({ cycle_id: '', level_id: '', name: '', type: 'semester', order: 1 });
    } catch (err) {
      addToast(err.message || t('periods.addError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('periods.title')}</h1>
          <p className="page-header__sub">{t('periods.subtitle')}</p>
        </div>
        <Link to="/admin/academique-liste" className="btn btn--ghost btn--sm">
          {t('periods.backLink')}
        </Link>
      </header>

      {/* Info école */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.875rem 1rem', background: 'rgba(18,183,106,0.08)', border: '1px solid rgba(18,183,106,0.2)', borderRadius: '0.75rem', marginBottom: '1.25rem' }}>
        <span style={{ fontSize: '1.25rem' }}>✅</span>
        <div>
          <strong style={{ fontSize: '0.9rem' }}>{t('periods.schoolInfoTitle')}</strong>
          <p style={{ margin: '0.1rem 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {t('periods.schoolInfoDesc')}
          </p>
        </div>
      </div>

      <GlassCard className="form-section">
        <form className="form-grid" onSubmit={submit}>
          <label className="field">
            <span>{t('periods.cycleLabel')}</span>
            <select value={form.cycle_id} onChange={(e) => setForm({ ...form, cycle_id: e.target.value, level_id: '' })}>
              <option value="">{t('periods.cycleDefault')}</option>
              {universityCycles.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t('periods.levelLabel')}</span>
            <select value={form.level_id} onChange={(e) => setForm({ ...form, level_id: e.target.value })} required disabled={!form.cycle_id}>
              <option value="">{t('periods.levelDefault')}</option>
              {filteredLevels.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t('common.name')}</span>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t('periods.namePlaceholder')} required />
          </label>
          <input type="hidden" value="semester" />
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
