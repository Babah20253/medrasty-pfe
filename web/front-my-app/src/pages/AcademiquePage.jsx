import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useMedrasty } from '../context/MedrastyContext';
import { useToast } from '../context/ToastContext';
import GlassCard from '../components/GlassCard';
import { DeleteIconButton, EditIconButton, RowActions } from '../components/actions/RowActionButtons';
import { SearchIcon } from '../components/icons/NavIcons';

const TABS = ['cycles', 'niveaux'];

/* ——— Modal d'impact ——— */
function ImpactModal({ target, onConfirm, onCancel, loading, t, impactLabels }) {
  if (!target) return null;
  const entries = Object.entries(target.impact || {}).filter(([, v]) => v > 0);

  return (
    <div
      className="cdialog-overlay"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <div className="cdialog">
        <div className="cdialog__icon-wrap cdialog__icon-wrap--danger">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
        </div>
        <h3 className="cdialog__title">{t('academic.deleteConfirmTitle')} « {target.name} » ?</h3>
        {entries.length > 0 ? (
          <>
            <p className="cdialog__message">{t('academic.deleteWillRemove')}</p>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1.25rem', textAlign: 'start' }}>
              {entries.map(([key, count]) => (
                <li key={key} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.3rem 0', borderBottom: '1px solid var(--border)', fontSize: '0.875rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{impactLabels[key] || key}</span>
                  <strong style={{ color: 'var(--danger)' }}>{count}</strong>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="cdialog__message">{t('academic.deleteNoData')}</p>
        )}
        <div className="cdialog__actions">
          <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={loading}>{t('common.cancel')}</button>
          <button type="button" className="btn btn--danger" onClick={onConfirm} disabled={loading}>
            {loading ? t('academic.deleting') : t('academic.deleteAll')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AcademiquePage() {
  const { t } = useLanguage();
  const { cycles, levels, periods, getImpact, updateCycle, deleteCycle, updateLevel, deleteLevel, updatePeriod, deletePeriod } = useMedrasty();
  const { addToast } = useToast();

  const TAB_LABELS = {
    cycles: t('academic.tabCycles'),
    niveaux: t('academic.tabLevels'),
  };

  const IMPACT_LABELS = {
    levels: t('academic.impactLevels'),
    periods: t('academic.impactPeriods'),
    classes: t('academic.impactClasses'),
    students: t('academic.impactStudents'),
    structured_subjects: t('academic.impactSubjects'),
    academic_modules: t('academic.impactModules'),
  };

  const [tab, setTab] = useState('cycles');
  const [search, setSearch] = useState('');

  /* ——— Filtres ——— */
  const [fType,   setFType]   = useState('');
  const [fCycle,  setFCycle]  = useState('');

  /* ——— Edit / impact delete ——— */
  const [editId,       setEditId]       = useState(null);
  const [editData,     setEditData]     = useState(null);
  const [impactTarget, setImpactTarget] = useState(null);
  const [deleting,     setDeleting]     = useState(false);

  /* ——— Lookups ——— */
  const getCycleName = id => cycles.find(c => c.id === Number(id))?.name || '—';

  const resetEdit = () => { setEditId(null); setEditData(null); };
  const changeTab = (t) => { setTab(t); setSearch(''); setFType(''); setFCycle(''); resetEdit(); };

  /* ——— Options filtres ——— */
  const cycleOptions  = useMemo(() => cycles, [cycles]);
  const levelOptions  = useMemo(() => fCycle ? levels.filter(l => l.cycle_id === Number(fCycle)) : levels, [levels, fCycle]);

  /* ——— Données filtrées ——— */
  const filteredCycles = useMemo(() => {
    const q = search.toLowerCase();
    return cycles.filter(c =>
      (!fType || c.institution_type === fType) &&
      (!q || c.name.toLowerCase().includes(q))
    ).sort((a, b) => a.order - b.order);
  }, [cycles, fType, search]);

  const filteredLevels = useMemo(() => {
    const q = search.toLowerCase();
    return levels.filter(l =>
      (!fCycle || l.cycle_id === Number(fCycle)) &&
      (!q || l.name.toLowerCase().includes(q))
    ).sort((a, b) => a.order - b.order);
  }, [levels, fCycle, search]);

  /* ——— Handlers ——— */
  const RESOURCE_MAP = {
    cycle:  'study-cycles',
    level:  'cycle-levels',
    period: 'level-periods',
  };
  const NAME_MAP = {
    cycle:  (id) => cycles.find((c) => c.id === id)?.name || '',
    level:  (id) => levels.find((l) => l.id === id)?.name || '',
    period: (id) => periods.find((p) => p.id === id)?.name || '',
  };

  const requestDelete = async (type, id) => {
    try {
      const impact = await getImpact(RESOURCE_MAP[type], id);
      setImpactTarget({ type, id, name: NAME_MAP[type](id), impact });
    } catch {
      setImpactTarget({ type, id, name: NAME_MAP[type](id), impact: {} });
    }
  };

  const handleForceDelete = async () => {
    if (!impactTarget) return;
    setDeleting(true);
    try {
      const { type, id } = impactTarget;
      if (type === 'cycle')  { await deleteCycle(id, true);  addToast(t('academic.cycleDeleted')); }
      if (type === 'level')  { await deleteLevel(id, true);  addToast(t('academic.levelDeleted')); }
      if (type === 'period') { await deletePeriod(id, true); addToast(t('academic.periodDeleted')); }
      setImpactTarget(null);
    } catch (err) {
      addToast(err.message || t('academic.deleteError'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleSave = async (type, id, form) => {
    try {
      if (type === 'cycle')  { await updateCycle(id, form);  addToast(t('academic.cycleUpdated')); }
      if (type === 'level')  { await updateLevel(id, form);  addToast(t('academic.levelUpdated')); }
      if (type === 'period') { await updatePeriod(id, form); addToast(t('academic.periodUpdated')); }
      resetEdit();
    } catch (err) {
      addToast(err.message || t('academic.updateError'));
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('academic.title')}</h1>
          <p className="page-header__sub">{t('academic.subtitle')}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link to="/admin/cycles" className="btn btn--ghost btn--sm">{t('academic.addCycleBtn')}</Link>
          <Link to="/admin/niveaux" className="btn btn--ghost btn--sm">{t('academic.addLevelBtn')}</Link>
        </div>
      </header>

      {/* ——— Tabs ——— */}
      <div className="mode-tabs">
        {TABS.map(tabKey => (
          <button key={tabKey} type="button" className={`mode-tab ${tab === tabKey ? 'mode-tab--active' : ''}`} onClick={() => changeTab(tabKey)}>
            {TAB_LABELS[tabKey]} ({tabKey === 'cycles' ? cycles.length : levels.length})
          </button>
        ))}
      </div>

      {/* ——— Filtres ——— */}
      <GlassCard className="filter-panel" style={{ marginBottom: '1rem' }}>
        <div className="filter-grid">
          {tab === 'cycles' && (
            <label className="field">
              <span>{t('academic.filterType')}</span>
              <select value={fType} onChange={e => setFType(e.target.value)}>
                <option value="">{t('academic.filterAll')}</option>
                <option value="university">{t('academic.typeUniversity')}</option>
                <option value="school">{t('academic.typeSchool')}</option>
              </select>
            </label>
          )}
          {tab === 'niveaux' && (
            <label className="field">
              <span>{t('academic.filterCycle')}</span>
              <select value={fCycle} onChange={e => setFCycle(e.target.value)}>
                <option value="">{t('academic.filterAll')}</option>
                {cycleOptions.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
          )}
        </div>
        <div className="filter-bar" style={{ marginTop: '0.75rem', marginBottom: 0 }}>
          <div className="filter-bar__search">
            <span className="filter-bar__search-icon"><SearchIcon /></span>
            <input type="search" placeholder={t('academic.searchPlaceholder')} value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          {(fType || fCycle || search) && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setFType(''); setFCycle(''); setSearch(''); }}>
              {t('common.reset')}
            </button>
          )}
        </div>
      </GlassCard>

      {/* ——— Table Cycles ——— */}
      {tab === 'cycles' && (
        <div className="dash-panel glass-card dash-panel--table">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('academic.colOrder')}</th>
                  <th>{t('academic.colName')}</th>
                  <th>{t('academic.colType')}</th>
                  <th>{t('academic.colActions')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredCycles.length === 0 ? (
                  <tr><td colSpan={4} className="empty-msg">{t('academic.emptyCycles')}</td></tr>
                ) : filteredCycles.map(c => (
                  editId === c.id ? (
                    <tr key={c.id} className="edit-inline-row">
                      <td colSpan={3}>
                        <div className="form-grid" style={{ margin: 0 }}>
                          <label className="field"><span>{t('common.name')}</span><input value={editData.name} onChange={e => setEditData({...editData, name: e.target.value})} /></label>
                          <label className="field"><span>{t('common.type')}</span>
                            <select value={editData.institution_type} onChange={e => setEditData({...editData, institution_type: e.target.value})}>
                              <option value="university">{t('academic.typeUniversity')}</option>
                              <option value="school">{t('academic.typeSchool')}</option>
                            </select>
                          </label>
                          <label className="field"><span>{t('common.order')}</span><input type="number" min={1} value={editData.order} onChange={e => setEditData({...editData, order: e.target.value})} /></label>
                        </div>
                      </td>
                      <td>
                        <RowActions>
                          <button type="button" className="btn btn--primary btn--sm" onClick={() => handleSave('cycle', c.id, editData)}>OK</button>
                          <button type="button" className="btn btn--ghost btn--sm" onClick={resetEdit}>✕</button>
                        </RowActions>
                      </td>
                    </tr>
                  ) : (
                    <tr key={c.id}>
                      <td className="text-muted">{c.order}</td>
                      <td><strong>{c.name}</strong></td>
                      <td><span className={`badge ${c.institution_type === 'university' ? 'badge--univ' : 'badge--school'}`}>{c.institution_type === 'university' ? t('academic.typeUniversity') : t('academic.typeSchool')}</span></td>
                      <td>
                        <RowActions>
                          <EditIconButton onClick={() => { setEditId(c.id); setEditData({ name: c.name, institution_type: c.institution_type, order: c.order }); }} />
                          <DeleteIconButton onClick={() => requestDelete('cycle', c.id)} />
                        </RowActions>
                      </td>
                    </tr>
                  )
                ))}
              </tbody>
            </table>
          </div>
          <div className="table-footer-info">
            <span className="text-muted">{filteredCycles.length} {filteredCycles.length !== 1 ? t('common.resultsPlural') : t('common.results')}</span>
          </div>
        </div>
      )}

      {/* ——— Table Niveaux ——— */}
      {tab === 'niveaux' && (
        <div className="dash-panel glass-card dash-panel--table">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('academic.colCycle')}</th>
                  <th>{t('academic.colLevel')}</th>
                  <th>{t('academic.colPeriods')}</th>
                  <th>{t('academic.colOrder')}</th>
                  <th>{t('academic.colActions')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredLevels.length === 0 ? (
                  <tr><td colSpan={5} className="empty-msg">{t('academic.emptyLevels')} <Link to="/admin/niveaux">{t('academic.addLevelLink')}</Link></td></tr>
                ) : filteredLevels.map(l => {
                  const levelPeriods = periods.filter(p => p.level_id === l.id).sort((a, b) => a.order - b.order);
                  const periodsLabel = levelPeriods.length
                    ? levelPeriods.map(p => p.name).join(' · ')
                    : <span className="text-muted">—</span>;
                  return (
                    editId === l.id ? (
                      <tr key={l.id} className="edit-inline-row">
                        <td colSpan={4}>
                          <div className="form-grid" style={{ margin: 0 }}>
                            <label className="field"><span>{t('common.name')}</span><input value={editData.name} onChange={e => setEditData({...editData, name: e.target.value})} /></label>
                            <label className="field"><span>{t('common.order')}</span><input type="number" min={1} value={editData.order} onChange={e => setEditData({...editData, order: e.target.value})} /></label>
                          </div>
                        </td>
                        <td>
                          <RowActions>
                            <button type="button" className="btn btn--primary btn--sm" onClick={() => handleSave('level', l.id, editData)}>OK</button>
                            <button type="button" className="btn btn--ghost btn--sm" onClick={resetEdit}>✕</button>
                          </RowActions>
                        </td>
                      </tr>
                    ) : (
                      <tr key={l.id}>
                        <td>{getCycleName(l.cycle_id)}</td>
                        <td><strong>{l.name}</strong></td>
                        <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{periodsLabel}</td>
                        <td className="text-muted">{l.order}</td>
                        <td>
                          <RowActions>
                            <EditIconButton onClick={() => { setEditId(l.id); setEditData({ cycle_id: l.cycle_id, name: l.name, order: l.order }); }} />
                            <DeleteIconButton onClick={() => requestDelete('level', l.id)} />
                          </RowActions>
                        </td>
                      </tr>
                    )
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="table-footer-info">
            <span className="text-muted">{filteredLevels.length} {filteredLevels.length !== 1 ? t('common.resultsPlural') : t('common.results')}</span>
          </div>
        </div>
      )}

      <ImpactModal
        target={impactTarget}
        loading={deleting}
        onConfirm={handleForceDelete}
        onCancel={() => setImpactTarget(null)}
        t={t}
        impactLabels={IMPACT_LABELS}
      />
    </div>
  );
}
