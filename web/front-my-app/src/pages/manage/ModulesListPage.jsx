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
    if (key === sortKey) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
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
      <button type="button" className="btn btn--ghost btn--sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>{t('modulesList.prevBtn')}</button>
      <span className="pagination__info">{t('modulesList.page')} {page} {t('modulesList.of')} {totalPages}</span>
      <button type="button" className="btn btn--ghost btn--sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>{t('modulesList.nextBtn')}</button>
    </div>
  );
}

export default function ModulesListPage() {
  const { t } = useLanguage();
  const {
    institutions, departments, specialities,
    cycles, levels, periods, modules,
    deleteModule, updateModule,
  } = useMedrasty();
  const { addToast } = useToast();

  /* ——— Filtres ——— */
  const [f, setF] = useState({ univ_id: '', dept_id: '', spec_id: '', cycle_id: '', level_id: '', period_id: '' });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [confirmId, setConfirmId] = useState(null);
  const [editId, setEditId] = useState(null);
  const [editForm, setEditForm] = useState(null);

  const setFilter = (key, val, reset = []) => {
    setF((prev) => { const n = { ...prev, [key]: val }; reset.forEach(r => { n[r] = ''; }); return n; });
    setPage(1);
  };

  /* ——— Options filtres ——— */
  const univOptions  = useMemo(() => institutions.filter(i => i.type === 'university'), [institutions]);
  const deptOptions  = useMemo(() => departments.filter(d => !f.univ_id || d.institution_id === Number(f.univ_id)), [departments, f.univ_id]);
  const specOptions  = useMemo(() => specialities.filter(s => !f.dept_id || s.department_id === Number(f.dept_id)), [specialities, f.dept_id]);
  const cycleOptions = useMemo(() => cycles.filter(c => c.institution_type === 'university'), [cycles]);
  const levelOptions = useMemo(() => levels.filter(l => !f.cycle_id || l.cycle_id === Number(f.cycle_id)), [levels, f.cycle_id]);
  const periodOptions= useMemo(() => periods.filter(p => !f.level_id || p.level_id === Number(f.level_id)), [periods, f.level_id]);

  /* ——— Helpers lookup ——— */
  const getName = (arr, id) => arr.find(x => x.id === Number(id))?.name || '—';

  /* ——— Filtrage ——— */
  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return modules.filter(m => {
      if (f.univ_id  && m.institution_id  !== Number(f.univ_id))  return false;
      if (f.dept_id  && m.department_id   !== Number(f.dept_id))  return false;
      if (f.spec_id  && m.speciality_id   !== Number(f.spec_id))  return false;
      if (f.level_id && m.level_id        !== Number(f.level_id)) return false;
      if (f.period_id&& m.period_id       !== Number(f.period_id))return false;
      if (q && !m.name.toLowerCase().includes(q) && !m.code.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [modules, f, search]);

  const { sorted, toggle, arrow } = useSort(filtered);
  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);
  const paged = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const hasFilter = Object.values(f).some(Boolean) || search;
  const reset = () => { setF({ univ_id:'', dept_id:'', spec_id:'', cycle_id:'', level_id:'', period_id:'' }); setSearch(''); setPage(1); };

  const startEdit = (m) => { setEditId(m.id); setEditForm({ name: m.name, code: m.code }); };
  const saveEdit = async () => {
    try {
      await updateModule(editId, { ...modules.find(m => m.id === editId), ...editForm });
      addToast(t('modulesList.updated'));
    } catch (err) {
      addToast(err.message || t('modulesList.updateError'));
    }
    setEditId(null); setEditForm(null);
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('modulesList.title')}</h1>
          <p className="page-header__sub">{filtered.length} {t('modulesList.title').toLowerCase().includes('module') ? (filtered.length !== 1 ? 'modules' : 'module') : ''} {filtered.length !== 1 ? t('common.resultsPlural') : t('common.results')}</p>
        </div>
        <Link to="/admin/modules" className="btn btn--primary">{t('modulesList.createBtn')}</Link>
      </header>

      {/* ——— Filtres ——— */}
      <GlassCard className="filter-panel">
        <div className="filter-grid">
          <label className="field">
            <span>{t('modulesList.filterUniv')}</span>
            <select value={f.univ_id} onChange={e => setFilter('univ_id', e.target.value, ['dept_id','spec_id'])}>
              <option value="">{t('modulesList.filterAllUniv')}</option>
              {univOptions.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>{t('modulesList.filterDept')}</span>
            <select value={f.dept_id} onChange={e => setFilter('dept_id', e.target.value, ['spec_id'])} disabled={!f.univ_id}>
              <option value="">{t('modulesList.filterAllDept')}</option>
              {deptOptions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>{t('modulesList.filterSpec')}</span>
            <select value={f.spec_id} onChange={e => setFilter('spec_id', e.target.value)} disabled={!f.dept_id}>
              <option value="">{t('modulesList.filterAllSpec')}</option>
              {specOptions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>{t('modulesList.filterCycle')}</span>
            <select value={f.cycle_id} onChange={e => setFilter('cycle_id', e.target.value, ['level_id','period_id'])}>
              <option value="">{t('modulesList.filterAllCycle')}</option>
              {cycleOptions.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>{t('modulesList.filterLevel')}</span>
            <select value={f.level_id} onChange={e => setFilter('level_id', e.target.value, ['period_id'])} disabled={!f.cycle_id}>
              <option value="">{t('modulesList.filterAllLevel')}</option>
              {levelOptions.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>{t('modulesList.filterPeriod')}</span>
            <select value={f.period_id} onChange={e => setFilter('period_id', e.target.value)} disabled={!f.level_id}>
              <option value="">{t('modulesList.filterAllPeriod')}</option>
              {periodOptions.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        </div>
        <div className="filter-bar" style={{ marginTop: '0.75rem', marginBottom: 0 }}>
          <div className="filter-bar__search">
            <span className="filter-bar__search-icon"><SearchIcon /></span>
            <input type="search" placeholder={t('modulesList.searchPlaceholder')} value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          {hasFilter && <button type="button" className="btn btn--ghost btn--sm" onClick={reset}>{t('common.reset')}</button>}
        </div>
      </GlassCard>

      {/* ——— Édition inline ——— */}
      {editId && editForm && (
        <GlassCard className="edit-panel" style={{ marginTop: '1rem' }}>
          <h3 style={{ marginBottom: '1rem', fontWeight: 600 }}>{t('modulesList.editTitle')}</h3>
          <div className="form-grid">
            <label className="field"><span>{t('modulesList.colName')}</span><input value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} /></label>
            <label className="field"><span>{t('modulesList.colCode')}</span><input value={editForm.code} onChange={e => setEditForm({...editForm, code: e.target.value})} /></label>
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
                <th className="sortable" onClick={() => toggle('name')}>{t('modulesList.colName')}{arrow('name')}</th>
                <th className="sortable" onClick={() => toggle('code')}>{t('modulesList.colCode')}{arrow('code')}</th>
                <th>{t('modulesList.colUniv')}</th>
                <th>{t('modulesList.colDept')}</th>
                <th>{t('modulesList.colSpec')}</th>
                <th>{t('modulesList.colLevel')}</th>
                <th>{t('modulesList.colPeriod')}</th>
                <th>{t('modulesList.colActions')}</th>
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 ? (
                <tr><td colSpan={8} className="empty-msg">
                  {hasFilter ? t('modulesList.emptyFiltered') : t('modulesList.emptyAll')}
                </td></tr>
              ) : paged.map(m => (
                <tr key={m.id}>
                  <td><strong>{m.name}</strong></td>
                  <td><code className="code-tag">{m.code}</code></td>
                  <td>{getName(institutions, m.institution_id)}</td>
                  <td>{getName(departments, m.department_id)}</td>
                  <td>{getName(specialities, m.speciality_id)}</td>
                  <td>{getName(levels, m.level_id)}</td>
                  <td>{getName(periods, m.period_id)}</td>
                  <td>
                    <RowActions>
                      <EditIconButton onClick={() => startEdit(m)} />
                      <DeleteIconButton onClick={() => setConfirmId(m.id)} />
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
        title={t('modulesList.deleteTitle')}
        message={t('modulesList.deleteMsg')}
        confirmLabel={t('modulesList.deleteConfirm')}
        variant="danger"
        onCancel={() => setConfirmId(null)}
        onConfirm={async () => {
          try { await deleteModule(confirmId); addToast(t('modulesList.deleted')); }
          catch (err) { addToast(err.message || t('modulesList.deleteError'), 'error'); }
          setConfirmId(null);
        }}
      />
    </div>
  );
}
