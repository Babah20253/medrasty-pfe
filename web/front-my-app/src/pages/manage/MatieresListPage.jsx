import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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

function Pagination({ page, totalPages, setPage }) {
  if (totalPages <= 1) return null;
  return (
    <div className="pagination">
      <button type="button" className="btn btn--ghost btn--sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>‹ Préc.</button>
      <span className="pagination__info">Page {page} / {totalPages}</span>
      <button type="button" className="btn btn--ghost btn--sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Suiv. ›</button>
    </div>
  );
}

export default function MatieresListPage() {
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
    const m = s.module_id ? getMod(s.module_id) : null;
    const isUniv = !!s.module_id;
    return {
      ...s,
      _isUniv: isUniv,
      _modName: m?.name || '—',
      _modCode: m?.code || '—',
      _inst: getInst(m?.institution_id)?.name || '—',
      _deptName: getName(departments, m?.department_id),
      _specName: getName(specialities, m?.speciality_id),
      _levelName: getName(levels, s.level_id),
      _periodName: getName(periods, s.period_id || m?.period_id),
    };
  }), [subjects, modules, institutions, departments, specialities, levels, periods]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ——— Filtrage ——— */
  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return enriched.filter(s => {
      if (instType === 'university' && !s._isUniv) return false;
      if (instType === 'school'     &&  s._isUniv) return false;
      const m = s.module_id ? getMod(s.module_id) : null;
      if (f.inst_id   && m?.institution_id !== Number(f.inst_id))   return false;
      if (f.dept_id   && m?.department_id  !== Number(f.dept_id))   return false;
      if (f.spec_id   && m?.speciality_id  !== Number(f.spec_id))   return false;
      if (f.level_id  && s.level_id        !== Number(f.level_id))  return false;
      if (f.period_id && (s.period_id || m?.period_id) !== Number(f.period_id)) return false;
      if (f.module_id && s.module_id !== Number(f.module_id))       return false;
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
  const saveEdit  = () => {
    const s = subjects.find(x => x.id === editId);
    updateSubject(editId, { ...s, name: editForm.name, coefficient: editForm.coefficient });
    addToast('Matière mise à jour.');
    setEditId(null); setEditForm(null);
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Liste des Matières</h1>
          <p className="page-header__sub">{filtered.length} matière{filtered.length !== 1 ? 's' : ''} trouvée{filtered.length !== 1 ? 's' : ''}</p>
        </div>
        <Link to="/matieres" className="btn btn--primary">+ Ajouter une matière</Link>
      </header>

      {/* ——— Type toggle ——— */}
      <div className="mode-tabs" style={{ marginBottom: '1rem' }}>
        <button type="button" className={`mode-tab ${instType === 'university' ? 'mode-tab--active' : ''}`} onClick={() => { setInstType('university'); reset(); }}>🎓 Université</button>
        <button type="button" className={`mode-tab ${instType === 'school' ? 'mode-tab--active' : ''}`} onClick={() => { setInstType('school'); reset(); }}>🏫 École</button>
      </div>

      {/* ——— Filtres ——— */}
      <GlassCard className="filter-panel">
        <div className="filter-grid">
          {instType === 'university' ? (
            <>
              <label className="field">
                <span>Université</span>
                <select value={f.inst_id} onChange={e => setFilter('inst_id', e.target.value, ['dept_id','spec_id','module_id'])}>
                  <option value="">Toutes</option>
                  {instOptions.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Département</span>
                <select value={f.dept_id} onChange={e => setFilter('dept_id', e.target.value, ['spec_id','module_id'])} disabled={!f.inst_id}>
                  <option value="">Tous</option>
                  {deptOptions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Spécialité</span>
                <select value={f.spec_id} onChange={e => setFilter('spec_id', e.target.value, ['module_id'])} disabled={!f.dept_id}>
                  <option value="">Toutes</option>
                  {specOptions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Cycle</span>
                <select value={f.cycle_id} onChange={e => setFilter('cycle_id', e.target.value, ['level_id','period_id'])}>
                  <option value="">Tous</option>
                  {cycleOptions.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Niveau</span>
                <select value={f.level_id} onChange={e => setFilter('level_id', e.target.value, ['period_id'])} disabled={!f.cycle_id}>
                  <option value="">Tous</option>
                  {levelOptions.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Période</span>
                <select value={f.period_id} onChange={e => setFilter('period_id', e.target.value)} disabled={!f.level_id}>
                  <option value="">Toutes</option>
                  {periodOptions.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Module</span>
                <select value={f.module_id} onChange={e => setFilter('module_id', e.target.value)}>
                  <option value="">Tous</option>
                  {moduleOptions.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </label>
            </>
          ) : (
            <>
              <label className="field">
                <span>Cycle</span>
                <select value={f.cycle_id} onChange={e => setFilter('cycle_id', e.target.value, ['level_id'])}>
                  <option value="">Tous</option>
                  {cycleOptions.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Niveau</span>
                <select value={f.level_id} onChange={e => setFilter('level_id', e.target.value)} disabled={!f.cycle_id}>
                  <option value="">Tous</option>
                  {levelOptions.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </label>
            </>
          )}
        </div>
        <div className="filter-bar" style={{ marginTop: '0.75rem', marginBottom: 0 }}>
          <div className="filter-bar__search">
            <span className="filter-bar__search-icon"><SearchIcon /></span>
            <input type="search" placeholder="Rechercher par nom de matière..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          {hasFilter && <button type="button" className="btn btn--ghost btn--sm" onClick={reset}>Réinitialiser</button>}
        </div>
      </GlassCard>

      {/* ——— Édition inline ——— */}
      {editId && editForm && (
        <GlassCard className="edit-panel" style={{ marginTop: '1rem' }}>
          <h3 style={{ marginBottom: '1rem', fontWeight: 600 }}>Modifier la matière</h3>
          <div className="form-grid">
            <label className="field"><span>Nom</span><input value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} /></label>
            <label className="field"><span>Coefficient</span><input type="number" min={1} max={20} step="0.5" value={editForm.coefficient} onChange={e => setEditForm({...editForm, coefficient: e.target.value})} /></label>
          </div>
          <div className="wizard-actions" style={{ marginTop: '1rem' }}>
            <button type="button" className="btn btn--ghost" onClick={() => { setEditId(null); setEditForm(null); }}>Annuler</button>
            <button type="button" className="btn btn--primary" onClick={saveEdit}>Enregistrer</button>
          </div>
        </GlassCard>
      )}

      {/* ——— Table ——— */}
      <div className="dash-panel glass-card dash-panel--table" style={{ marginTop: '1rem' }}>
        <div className="table-wrap">
          <table className="data-table sortable-table">
            <thead>
              <tr>
                <th className="sortable" onClick={() => toggle('name')}>Matière{arrow('name')}</th>
                <th className="sortable" onClick={() => toggle('coefficient')}>Coef.{arrow('coefficient')}</th>
                {instType === 'university' && <><th>Module</th><th>Département</th><th>Spécialité</th><th>Période</th></>}
                <th>Niveau</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 ? (
                <tr><td colSpan={instType === 'university' ? 8 : 4} className="empty-msg">
                  {hasFilter ? 'Aucune matière ne correspond aux filtres.' : 'Aucune matière enregistrée.'}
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
            {sorted.length} résultat{sorted.length !== 1 ? 's' : ''}
          </span>
          <Pagination page={page} totalPages={totalPages} setPage={setPage} />
        </div>
      </div>

      <ConfirmDialog
        open={!!confirmId}
        title="Supprimer la matière"
        message="Cette action est irréversible. Confirmer la suppression ?"
        onCancel={() => setConfirmId(null)}
        onConfirm={() => { deleteSubject(confirmId); addToast('Matière supprimée.'); setConfirmId(null); }}
      />
    </div>
  );
}
