import React, { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useSecretary } from '../../context/SecretaryContext';
import { apiGet, apiPost, apiDelete } from '../../utils/api';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import { dateLocale } from '../../i18n/dateLocale';

const PUBLIC_ORIGIN = window.location.origin;

function scopeLabel(link, t) {
  if (link.scope === 'all') return t('secretary.enrollmentLinksPage.scopeAll');
  if (link.school_cycle) return `${t('secretary.enrollmentLinksPage.scopeCycle')} : ${link.school_cycle}`;
  if (link.specialty_name) return `${t('secretary.enrollmentLinksPage.scopeSpecialty')} : ${link.specialty_name}`;
  if (link.department_name) return `${t('secretary.enrollmentLinksPage.scopeDepartment')} : ${link.department_name}`;
  if (link.level_name) return `${t('secretary.enrollmentLinksPage.scopeLevel')} : ${link.level_name}`;
  if (link.class_name) return `${t('secretary.enrollmentLinksPage.scopeClass')} : ${link.class_name}`;
  return '—';
}

function CreateModal({ onClose, onCreated, t, school }) {
  const isUniversity = school?.type === 'university';

  const [scope, setScope] = useState('all');
  const [departments, setDepartments] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [classes, setClasses] = useState([]);
  const [levels, setLevels] = useState([]);
  const [form, setForm] = useState({ school_cycle: '', department_id: '', specialty_id: '', level_id: '', school_class_id: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const SCOPE_OPTIONS = isUniversity
    ? ['all', 'department', 'specialty', 'level', 'class']
    : ['all', 'cycle', 'level', 'class'];

  const SCHOOL_CYCLES = ['primary', 'college', 'high_school'];
  const CYCLE_LABELS = { primary: t('manager.createSecretairePage.cycle_primary'), college: t('manager.createSecretairePage.cycle_college'), high_school: t('manager.createSecretairePage.cycle_high_school') };

  useEffect(() => {
    if (isUniversity) {
      apiGet('/api/academics/university-departments/').then((d) => setDepartments(Array.isArray(d) ? d : (d?.results || []))).catch(() => {});
      apiGet('/api/academics/department-specialties/').then((d) => setSpecialties(Array.isArray(d) ? d : (d?.results || []))).catch(() => {});
    }
    apiGet('/api/academics/levels/').then((d) => setLevels(Array.isArray(d) ? d : (d?.results || []))).catch(() => {});
    apiGet('/api/academics/classes/').then((d) => setClasses(Array.isArray(d) ? d : (d?.results || []))).catch(() => {});
  }, [isUniversity]);

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const submit = async () => {
    setSaving(true);
    setError('');
    try {
      const body = {};
      if (scope === 'all') body.scope = 'all';
      else if (scope === 'cycle') body.school_cycle = form.school_cycle;
      else if (scope === 'department') body.department_id = Number(form.department_id);
      else if (scope === 'specialty') body.specialty_id = Number(form.specialty_id);
      else if (scope === 'level') body.level_id = Number(form.level_id);
      else if (scope === 'class') body.school_class_id = Number(form.school_class_id);

      const created = await apiPost('/api/enrollment/links/', body);
      onCreated(created);
    } catch (err) {
      setError(err?.message || t('secretary.enrollmentLinksPage.errorCreate'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ background: 'var(--color-surface,#fff)', borderRadius: 12, padding: '1.5rem', width: '100%', maxWidth: 480, boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
        <h3 style={{ margin: '0 0 1.25rem' }}>{t('secretary.enrollmentLinksPage.createTitle')}</h3>

        <label className="field" style={{ marginBottom: '0.75rem' }}>
          <span>{t('secretary.enrollmentLinksPage.scopeType')}</span>
          <select className="search-input" value={scope} onChange={(e) => setScope(e.target.value)}>
            {SCOPE_OPTIONS.map((s) => <option key={s} value={s}>{t(`secretary.enrollmentLinksPage.scope_${s}`)}</option>)}
          </select>
        </label>

        {scope === 'cycle' && (
          <label className="field" style={{ marginBottom: '0.75rem' }}>
            <span>{t('secretary.enrollmentLinksPage.scopeCycle')}</span>
            <select className="search-input" value={form.school_cycle} onChange={(e) => set('school_cycle', e.target.value)}>
              <option value="">— Choisir —</option>
              {SCHOOL_CYCLES.map((c) => <option key={c} value={c}>{CYCLE_LABELS[c]}</option>)}
            </select>
          </label>
        )}
        {scope === 'department' && (
          <label className="field" style={{ marginBottom: '0.75rem' }}>
            <span>{t('secretary.enrollmentLinksPage.scopeDepartment')}</span>
            <select className="search-input" value={form.department_id} onChange={(e) => set('department_id', e.target.value)}>
              <option value="">— Choisir —</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
        )}
        {scope === 'specialty' && (
          <label className="field" style={{ marginBottom: '0.75rem' }}>
            <span>{t('secretary.enrollmentLinksPage.scopeSpecialty')}</span>
            <select className="search-input" value={form.specialty_id} onChange={(e) => set('specialty_id', e.target.value)}>
              <option value="">— Choisir —</option>
              {specialties.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
        )}
        {scope === 'level' && (
          <label className="field" style={{ marginBottom: '0.75rem' }}>
            <span>{t('secretary.enrollmentLinksPage.scopeLevel')}</span>
            <select className="search-input" value={form.level_id} onChange={(e) => set('level_id', e.target.value)}>
              <option value="">— Choisir —</option>
              {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>
        )}
        {scope === 'class' && (
          <label className="field" style={{ marginBottom: '0.75rem' }}>
            <span>{t('secretary.enrollmentLinksPage.scopeClass')}</span>
            <select className="search-input" value={form.school_class_id} onChange={(e) => set('school_class_id', e.target.value)}>
              <option value="">— Choisir —</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        )}

        {/* Info */}
        <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8, padding: '0.75rem', fontSize: '0.82rem', color: '#0369a1', marginBottom: '1rem' }}>
          ℹ️ {t('secretary.enrollmentLinksPage.createHint')}
        </div>

        {error && <p style={{ color: '#dc2626', fontSize: '0.85rem', marginBottom: '0.75rem' }}>{error}</p>}

        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>{t('common.cancel')}</button>
          <button type="button" className="btn btn--primary" onClick={submit} disabled={saving}>
            {saving ? t('secretary.enrollmentLinksPage.creating') : t('secretary.enrollmentLinksPage.createBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SecretaryEnrollmentLinksPage() {
  const { school } = useSecretary();
  const { t } = useLanguage();
  const { addToast } = useToast();

  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const fetchLinks = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiGet('/api/enrollment/links/');
      setLinks(Array.isArray(data) ? data : (data?.results || []));
    } catch {
      addToast(t('secretary.enrollmentLinksPage.errorLoad'), 'error');
    } finally {
      setLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetchLinks(); }, [fetchLinks]);

  const handleCreated = (link) => {
    setLinks((prev) => [link, ...prev]);
    setShowCreate(false);
    addToast(t('secretary.enrollmentLinksPage.created'));
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await apiDelete(`/api/enrollment/links/${deleteId}/`);
      setLinks((prev) => prev.filter((l) => l.id !== deleteId));
      addToast(t('secretary.enrollmentLinksPage.deleted'));
    } catch {
      addToast(t('secretary.enrollmentLinksPage.errorDelete'), 'error');
    } finally {
      setDeleteId(null);
    }
  };

  const copyLink = (link) => {
    const url = `${PUBLIC_ORIGIN}/api/enrollment/public/${link.token}/form/`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(link.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  return (
    <div className="page">
      <header className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>{t('secretary.enrollmentLinksPage.title')}</h1>
          <p className="page-header__sub">{t('secretary.enrollmentLinksPage.subtitle')}</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={() => setShowCreate(true)}>
          + {t('secretary.enrollmentLinksPage.createBtn')}
        </button>
      </header>

      <GlassCard>
        {loading ? (
          <p style={{ color: 'var(--color-muted)' }}>{t('common.loading')}</p>
        ) : links.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
            <p style={{ opacity: 0.5, marginBottom: '1rem' }}>{t('secretary.enrollmentLinksPage.noLinks')}</p>
            <button type="button" className="btn btn--primary" onClick={() => setShowCreate(true)}>
              + {t('secretary.enrollmentLinksPage.createBtn')}
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {links.map((link) => {
              const publicUrl = `${PUBLIC_ORIGIN}/api/enrollment/public/${link.token}/form/`;
              const isCopied = copiedId === link.id;
              return (
                <div key={link.id} style={{ padding: '1rem 1.25rem', border: '1px solid rgba(0,0,0,0.08)', borderRadius: '0.75rem', background: 'rgba(255,255,255,0.5)' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.25rem' }}>
                        🔗 {scopeLabel(link, t)}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.78rem', color: 'var(--color-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 300 }}>
                          {publicUrl}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-muted)', marginTop: '0.25rem' }}>
                        {t('secretary.enrollmentLinksPage.created')} {link.created_at ? new Date(link.created_at).toLocaleDateString(dateLocale()) : ''}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => copyLink(link)}>
                        {isCopied ? `✓ ${t('ui.comp.copied')}` : t('secretary.enrollmentLinksPage.copy')}
                      </button>
                      <a href={publicUrl} target="_blank" rel="noopener noreferrer" className="btn btn--ghost btn--sm">
                        {t('secretary.enrollmentLinksPage.open')}
                      </a>
                      <button type="button" className="btn btn--sm" style={{ color: '#dc2626', background: 'none', border: '1px solid #dc2626' }} onClick={() => setDeleteId(link.id)}>
                        {t('common.delete')}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </GlassCard>

      {showCreate && (
        <CreateModal onClose={() => setShowCreate(false)} onCreated={handleCreated} t={t} school={school} />
      )}

      <ConfirmDialog
        open={!!deleteId}
        title={t('secretary.enrollmentLinksPage.deleteTitle')}
        message={t('secretary.enrollmentLinksPage.deleteMsg')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
