import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useMedrasty } from '../../context/MedrastyContext';
import { useToast } from '../../context/ToastContext';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import { DeleteIconButton, EditIconButton, RowActions } from '../../components/actions/RowActionButtons';
import { SearchIcon } from '../../components/icons/NavIcons';

const PAGE_SIZE = 10;

function useSort(items, defaultKey = 'name') {
  const [sortKey, setSortKey] = useState(defaultKey);
  const [sortDir, setSortDir] = useState('asc');
  const toggle = (key) => {
    if (key === sortKey) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };
  const sorted = useMemo(() => [...items].sort((a, b) => {
    const av = (a[sortKey] ?? '').toString().toLowerCase();
    const bv = (b[sortKey] ?? '').toString().toLowerCase();
    return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
  }), [items, sortKey, sortDir]);
  const arrow = (key) => sortKey === key ? (sortDir === 'asc' ? ' ↑' : ' ↓') : '';
  return { sorted, toggle, arrow };
}

function Pagination({ page, totalPages, setPage, t }) {
  if (totalPages <= 1) return null;
  return (
    <div className="pagination">
      <button type="button" className="btn btn--ghost btn--sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>{t('matieresList.prevBtn')}</button>
      <span className="pagination__info">{t('matieresList.page')} {page} {t('matieresList.of')} {totalPages}</span>
      <button type="button" className="btn btn--ghost btn--sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>{t('matieresList.nextBtn')}</button>
    </div>
  );
}

export default function MatieresListPage() {
  const { t } = useLanguage();
  const {
    institutions, departments, specialities,
    cycles, levels, periods, modules, subjects,
    deleteSubject, updateSubject,
  } = useMedrasty();
  const { addToast } = useToast();

  const [instType, setInstType] = useState('university');
  const [f, setF] = useState({ inst_id:'', dept_id:'', spec_id:'', cycle_id:'', level_id:'', period_id:'', module_id:'' });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [confirmId, setConfirmId] = useState(null);
  const [editId, setEditId] = useState(null);
  const [editForm, setEditForm] = useState(null);

  const setFilter = (key, val, reset = []) => {
    setF(prev => { const n = { ...prev, [key]: val }; reset.forEach(r => { n[r] = ''; }); return n; });
    setPage(1);
  };

  /* ——— Lookup helpers ——— */
  const getName = (arr, id) => arr.find(x => x.id === Number(id))?.name || '—';
  const getInst  = id => institutions.find(i => i.id === Number(id));
  const getMod   = id => modules.find(m => m.id === Number(id));

  /* ——— Filter options ——— */
  const instOptions   = useMemo(() => institutions.filter(i => i.type === instType), [institutions, instType]);
  const deptOptions   = useMemo(() => departments.filter(d => !f.inst_id || d.institution_id === Number(f.inst_id)), [departments, f.inst_id]);
  const specOptions   = useMemo(() => specialities.filter(s => !f.dept_id || s.department_id === Number(f.dept_id)), [specialities, f.dept_id]);
  const cycleOptions  = useMemo(() => cycles.filter(c => c.institution_type === instType), [cycles, instType]);
  const levelOptions  = useMemo(() => levels.filter(l => !f.cycle_id || l.cycle_id === Number(f.cycle_id)), [levels, f.cycle_id]);
  const periodOptions = useMemo(() => periods.filter(p => !f.level_id || p.level_id === Number(f.level_id)), [periods, f.level_id]);
  const moduleOptions = useMemo(() => {
    if (instType === 'school') return [];
    return modules.filter(m =>
      (!f.inst_id   || m.institution_id === Number(f.inst_id)) &&
      (!f.dept_id   || m.department_id  === Number(f.dept_id)) &&
      (!f.spec_id   || m.speciality_id  === Number(f.spec_id)) &&
      (!f.level_id  || m.level_id       === Number(f.level_id)) &&
      (!f.period_id || m.period_id      === Number(f.period_id))
    );
  }, [modules, f, instType]);

  /* ——— Enrichissement des matières ——— */
  const enriched = useMemo(() => subjects.map(s => {
    const isUniv = s.mode === 'university';
    const m = s.module_id ? getMod(s.module_id) : null;
    return {
      ...s,
      _isUniv: isUniv,
      _modName: m?.name || '—',
      _inst: getInst(s.university_id)?.name || '—',
      _deptName: getName(departments, s.department_id),
      _specName: getName(specialities, s.specialty_id),
      _levelName: getName(levels, s.level_id),
      _periodName: getName(periods, s.period_id),
    };
  }), [subjects, modules, institutions, departments, specialities, levels, periods]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ——— Filtrage ——— */
  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return enriched.filter(s => {
      if (instType === 'university' && !s._isUniv) return false;
      if (instType === 'school'     &&  s._isUniv) return false;
      if (f.inst_id   && s.university_id  !== Number(f.inst_id))  return false;
      if (f.dept_id   && s.department_id  !== Number(f.dept_id))  return false;
      if (f.spec_id   && s.specialty_id   !== Number(f.spec_id))  return false;
      if (f.level_id  && s.level_id       !== Number(f.level_id)) return false;
      if (f.period_id && s.period_id      !== Number(f.period_id)) return false;
      if (f.module_id && s.module_id      !== Number(f.module_id)) return false;
      if (q && !s.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [enriched, f, instType, search]); // eslint-disable-line react-hooks/exhaustive-deps

  const { sorted, toggle, arrow } = useSort(filtered);
  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);
  const paged = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const hasFilter = Object.values(f).some(Boolean) || search;
  const reset = () => { setF({ inst_id:'', dept_id:'', spec_id:'', cycle_id:'', level_id:'', period_id:'', module_id:'' }); setSearch(''); setPage(1); };

  const startEdit = (s) => { setEditId(s.id); setEditForm({ name: s.name, coefficient: s.coefficient }); };
  const saveEdit  = async () => {
    try {
      await updateSubject(editId, { name: editForm.name, coefficient: editForm.coefficient });
      addToast(t('matieresList.updated'));
    } catch (err) {
      addToast(err.message || t('matieresList.updateError'));
    }
    setEditId(null); setEditForm(null);
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('matieresList.title')}</h1>
          <p className="page-header__sub">{filtered.length} {filtered.length !== 1 ? t('common.resultsPlural') : t('common.results')}</p>
        </div>
        <Link to="/admin/matieres" className="btn btn--primary">{t('matieresList.createBtn')}</Link>
      </header>

      {/* ——— Type toggle ——— */}
      <div className="mode-tabs" style={{ marginBottom: '1rem' }}>
        <button type="button" className={`mode-tab ${instType === 'university' ? 'mode-tab--active' : ''}`} onClick={() => { setInstType('university'); reset(); }}>{t('matieresList.tabUniversity')}</button>
        <button type="button" className={`mode-tab ${instType === 'school' ? 'mode-tab--active' : ''}`} onClick={() => { setInstType('school'); reset(); }}>{t('matieresList.tabSchool')}</button>
      </div>

      {/* ——— Filtres ——— */}
      <GlassCard className="filter-panel">
        <div className="filter-grid">
          {instType === 'university' ? (
            <>
              <label className="field">
                <span>{t('matieresList.filterUniv')}</span>
                <select value={f.inst_id} onChange={e => setFilter('inst_id', e.target.value, ['dept_id','spec_id','module_id'])}>
                  <option value="">{t('matieresList.filterAllUniv')}</option>
                  {instOptions.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>{t('matieresList.filterDept')}</span>
                <select value={f.dept_id} onChange={e => setFilter('dept_id', e.target.value, ['spec_id','module_id'])} disabled={!f.inst_id}>
                  <option value="">{t('matieresList.filterAllDept')}</option>
                  {deptOptions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>{t('matieresList.filterSpec')}</span>
                <select value={f.spec_id} onChange={e => setFilter('spec_id', e.target.value, ['module_id'])} disabled={!f.dept_id}>
                  <option value="">{t('matieresList.filterAllSpec')}</option>
                  {specOptions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>{t('matieresList.filterCycle')}</span>
                <select value={f.cycle_id} onChange={e => setFilter('cycle_id', e.target.value, ['level_id','period_id'])}>
                  <option value="">{t('matieresList.filterAllCycle')}</option>
                  {cycleOptions.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>{t('matieresList.filterLevel')}</span>
                <select value={f.level_id} onChange={e => setFilter('level_id', e.target.value, ['period_id'])} disabled={!f.cycle_id}>
                  <option value="">{t('matieresList.filterAllLevel')}</option>
                  {levelOptions.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>{t('matieresList.filterPeriod')}</span>
                <select value={f.period_id} onChange={e => setFilter('period_id', e.target.value)} disabled={!f.level_id}>
                  <option value="">{t('matieresList.filterAllPeriod')}</option>
                  {periodOptions.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>{t('matieresList.filterModule')}</span>
                <select value={f.module_id} onChange={e => setFilter('module_id', e.target.value)}>
                  <option value="">{t('matieresList.filterAllModule')}</option>
                  {moduleOptions.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </label>
            </>
          ) : (
            <>
              <label className="field">
                <span>{t('matieresList.filterCycle')}</span>
                <select value={f.cycle_id} onChange={e => setFilter('cycle_id', e.target.value, ['level_id'])}>
                  <option value="">{t('matieresList.filterAllCycle')}</option>
                  {cycleOptions.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>{t('matieresList.filterLevel')}</span>
                <select value={f.level_id} onChange={e => setFilter('level_id', e.target.value)} disabled={!f.cycle_id}>
                  <option value="">{t('matieresList.filterAllLevel')}</option>
                  {levelOptions.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </label>
            </>
          )}
        </div>
        <div className="filter-bar" style={{ marginTop: '0.75rem', marginBottom: 0 }}>
          <div className="filter-bar__search">
            <span className="filter-bar__search-icon"><SearchIcon /></span>
            <input type="search" placeholder={t('matieresList.searchPlaceholder')} value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          {hasFilter && <button type="button" className="btn btn--ghost btn--sm" onClick={reset}>{t('common.reset')}</button>}
        </div>
      </GlassCard>

      {/* ——— Édition inline ——— */}
      {editId && editForm && (
        <GlassCard className="edit-panel" style={{ marginTop: '1rem' }}>
          <h3 style={{ marginBottom: '1rem', fontWeight: 600 }}>{t('matieresList.editTitle')}</h3>
          <div className="form-grid">
            <label className="field"><span>{t('matieresList.colMatiere')}</span><input value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} /></label>
            <label className="field"><span>{t('matieresList.coefficient')}</span><input type="number" min={1} max={20} step="0.5" value={editForm.coefficient} onChange={e => setEditForm({...editForm, coefficient: e.target.value})} /></label>
          </div>
          <div className="wizard-actions" style={{ marginTop: '1rem' }}>
            <button type="button" className="btn btn--ghost" onClick={() => { setEditId(null); setEditForm(null); }}>{t('common.cancel')}</button>
            <button type="button" className="btn btn--primary" onClick={saveEdit}>{t('common.save')}</button>
          </div>
        </GlassCard>
      )}

      {/* ——— Table ——— */}
      <div className="dash-panel glass-card dash-panel--table" style={{ marginTop: '1rem' }}>
        <div className="table-wrap">
          <table className="data-table sortable-table">
            <thead>
              <tr>
                <th className="sortable" onClick={() => toggle('name')}>{t('matieresList.colMatiere')}{arrow('name')}</th>
                <th className="sortable" onClick={() => toggle('coefficient')}>{t('matieresList.colCoef')}{arrow('coefficient')}</th>
                {instType === 'university' && <><th>{t('matieresList.colModule')}</th><th>{t('matieresList.colDept')}</th><th>{t('matieresList.colSpec')}</th><th>{t('matieresList.colPeriod')}</th></>}
                <th>{t('matieresList.colLevel')}</th>
                <th>{t('matieresList.colActions')}</th>
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 ? (
                <tr><td colSpan={instType === 'university' ? 8 : 4} className="empty-msg">
                  {hasFilter ? t('matieresList.emptyFiltered') : t('matieresList.emptyAll')}
                </td></tr>
              ) : paged.map(s => (
                <tr key={s.id}>
                  <td><strong>{s.name}</strong></td>
                  <td><span className="badge badge--muted">{s.coefficient}</span></td>
                  {instType === 'university' && (
                    <><td>{s._modName}</td><td>{s._deptName}</td><td>{s._specName}</td><td>{s._periodName}</td></>
                  )}
                  <td>{s._levelName}</td>
                  <td>
                    <RowActions>
                      <EditIconButton onClick={() => startEdit(s)} />
                      <DeleteIconButton onClick={() => setConfirmId(s.id)} />
                    </RowActions>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ padding: '0.75rem 1.5rem', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="text-muted" style={{ fontSize: '0.82rem' }}>
            {sorted.length} {sorted.length !== 1 ? t('common.resultsPlural') : t('common.results')}
          </span>
          <Pagination page={page} totalPages={totalPages} setPage={setPage} t={t} />
        </div>
      </div>

      <ConfirmDialog
        open={!!confirmId}
        title={t('matieresList.deleteTitle')}
        message={t('matieresList.deleteMsg')}
        confirmLabel={t('matieresList.deleteConfirm')}
        variant="danger"
        onCancel={() => setConfirmId(null)}
        onConfirm={async () => {
          try { await deleteSubject(confirmId); addToast(t('matieresList.deleted')); }
          catch (err) { addToast(err.message || t('matieresList.deleteError'), 'error'); }
          setConfirmId(null);
        }}
      />
    </div>
  );
}
