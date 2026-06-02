import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMedrasty } from '../context/MedrastyContext';
import { useToast } from '../context/ToastContext';
import GlassCard from '../components/GlassCard';
import ConfirmDialog from '../components/ConfirmDialog';
import { DeleteIconButton, EditIconButton, RowActions } from '../components/actions/RowActionButtons';
import { SearchIcon } from '../components/icons/NavIcons';

const TABS = ['cycles', 'niveaux', 'periodes'];
const TAB_LABELS = { cycles: 'Cycles', niveaux: 'Niveaux', periodes: 'Périodes' };

/* ——— Inline edit row ——— */
function EditRow({ fields, onSave, onCancel, colspan }) {
  const [form, setForm] = useState(fields);
  return (
    <tr className="edit-inline-row">
      <td colSpan={colspan}>
        <div className="form-grid" style={{ margin: 0 }}>
          {Object.entries(form).filter(([k]) => !k.startsWith('_')).map(([key, val]) => (
            <label key={key} className="field">
              <span>{key}</span>
              <input value={val} onChange={e => setForm({ ...form, [key]: e.target.value })} />
            </label>
          ))}
        </div>
      </td>
      <td>
        <RowActions>
          <button type="button" className="btn btn--primary btn--sm" onClick={() => onSave(form)}>OK</button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onCancel}>✕</button>
        </RowActions>
      </td>
    </tr>
  );
}

export default function AcademiquePage() {
  const { cycles, levels, periods, updateCycle, deleteCycle, updateLevel, deleteLevel, updatePeriod, deletePeriod } = useMedrasty();
  const { addToast } = useToast();

  const [tab, setTab] = useState('cycles');
  const [search, setSearch] = useState('');

  /* ——— Filtres ——— */
  const [fType,   setFType]   = useState('');   // pour cycles
  const [fCycle,  setFCycle]  = useState('');   // pour niveaux + périodes
  const [fLevel,  setFLevel]  = useState('');   // pour périodes

  /* ——— Edit / confirm ——— */
  const [editId,   setEditId]   = useState(null);
  const [editData, setEditData] = useState(null);
  const [confirm,  setConfirm]  = useState(null); // { type, id }

  /* ——— Lookups ——— */
  const getCycleName = id => cycles.find(c => c.id === Number(id))?.name || '—';
  const getLevelName = id => levels.find(l => l.id === Number(id))?.name || '—';

  const resetEdit = () => { setEditId(null); setEditData(null); };
  const changeTab = (t) => { setTab(t); setSearch(''); setFType(''); setFCycle(''); setFLevel(''); resetEdit(); };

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

  const filteredPeriods = useMemo(() => {
    const q = search.toLowerCase();
    return periods.filter(p => {
      const lvl = levels.find(l => l.id === p.level_id);
      if (fCycle && lvl?.cycle_id !== Number(fCycle)) return false;
      if (fLevel && p.level_id !== Number(fLevel))    return false;
      if (q && !p.name.toLowerCase().includes(q))     return false;
      return true;
    }).sort((a, b) => a.order - b.order);
  }, [periods, levels, fCycle, fLevel, search]);

  /* ——— Handlers ——— */
  const handleDelete = () => {
    if (!confirm) return;
    if (confirm.type === 'cycle')  { deleteCycle(confirm.id);  addToast('Cycle supprimé.'); }
    if (confirm.type === 'level')  { deleteLevel(confirm.id);  addToast('Niveau supprimé.'); }
    if (confirm.type === 'period') { deletePeriod(confirm.id); addToast('Période supprimée.'); }
    setConfirm(null);
  };

  const handleSave = (type, id, form) => {
    if (type === 'cycle')  { updateCycle(id, form);  addToast('Cycle mis à jour.'); }
    if (type === 'level')  { updateLevel(id, form);  addToast('Niveau mis à jour.'); }
    if (type === 'period') { updatePeriod(id, form); addToast('Période mise à jour.'); }
    resetEdit();
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Structure académique</h1>
          <p className="page-header__sub">Liste des cycles, niveaux et périodes</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link to="/cycles" className="btn btn--ghost btn--sm">+ Cycle</Link>
          <Link to="/niveaux" className="btn btn--ghost btn--sm">+ Niveau</Link>
          <Link to="/periodes" className="btn btn--ghost btn--sm">+ Période</Link>
        </div>
      </header>

      {/* ——— Tabs ——— */}
      <div className="mode-tabs">
        {TABS.map(t => (
          <button key={t} type="button" className={`mode-tab ${tab === t ? 'mode-tab--active' : ''}`} onClick={() => changeTab(t)}>
            {TAB_LABELS[t]} ({t === 'cycles' ? cycles.length : t === 'niveaux' ? levels.length : periods.length})
          </button>
        ))}
      </div>

      {/* ——— Filtres ——— */}
      <GlassCard className="filter-panel" style={{ marginBottom: '1rem' }}>
        <div className="filter-grid">
          {tab === 'cycles' && (
            <label className="field">
              <span>Type</span>
              <select value={fType} onChange={e => setFType(e.target.value)}>
                <option value="">Tous</option>
                <option value="university">Université</option>
                <option value="school">École</option>
              </select>
            </label>
          )}
          {(tab === 'niveaux' || tab === 'periodes') && (
            <label className="field">
              <span>Cycle</span>
              <select value={fCycle} onChange={e => { setFCycle(e.target.value); setFLevel(''); }}>
                <option value="">Tous</option>
                {cycleOptions.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
          )}
          {tab === 'periodes' && (
            <label className="field">
              <span>Niveau</span>
              <select value={fLevel} onChange={e => setFLevel(e.target.value)} disabled={!fCycle}>
                <option value="">Tous</option>
                {levelOptions.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </label>
          )}
        </div>
        <div className="filter-bar" style={{ marginTop: '0.75rem', marginBottom: 0 }}>
          <div className="filter-bar__search">
            <span className="filter-bar__search-icon"><SearchIcon /></span>
            <input type="search" placeholder="Rechercher..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          {(fType || fCycle || fLevel || search) && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setFType(''); setFCycle(''); setFLevel(''); setSearch(''); }}>
              Réinitialiser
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
                <tr><th>Ordre</th><th>Nom</th><th>Type</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filteredCycles.length === 0 ? (
                  <tr><td colSpan={4} className="empty-msg">Aucun cycle trouvé.</td></tr>
                ) : filteredCycles.map(c => (
                  editId === c.id ? (
                    <tr key={c.id} className="edit-inline-row">
                      <td colSpan={3}>
                        <div className="form-grid" style={{ margin: 0 }}>
                          <label className="field"><span>Nom</span><input value={editData.name} onChange={e => setEditData({...editData, name: e.target.value})} /></label>
                          <label className="field"><span>Type</span>
                            <select value={editData.institution_type} onChange={e => setEditData({...editData, institution_type: e.target.value})}>
                              <option value="university">Université</option>
                              <option value="school">École</option>
                            </select>
                          </label>
                          <label className="field"><span>Ordre</span><input type="number" min={1} value={editData.order} onChange={e => setEditData({...editData, order: e.target.value})} /></label>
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
                      <td><span className={`badge ${c.institution_type === 'university' ? 'badge--univ' : 'badge--school'}`}>{c.institution_type === 'university' ? 'Université' : 'École'}</span></td>
                      <td>
                        <RowActions>
                          <EditIconButton onClick={() => { setEditId(c.id); setEditData({ name: c.name, institution_type: c.institution_type, order: c.order }); }} />
                          <DeleteIconButton onClick={() => setConfirm({ type: 'cycle', id: c.id })} />
                        </RowActions>
                      </td>
                    </tr>
                  )
                ))}
              </tbody>
            </table>
          </div>
          <div className="table-footer-info">
            <span className="text-muted">{filteredCycles.length} résultat{filteredCycles.length !== 1 ? 's' : ''}</span>
          </div>
        </div>
      )}

      {/* ——— Table Niveaux ——— */}
      {tab === 'niveaux' && (
        <div className="dash-panel glass-card dash-panel--table">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Cycle</th><th>Niveau</th><th>Ordre</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filteredLevels.length === 0 ? (
                  <tr><td colSpan={4} className="empty-msg">Aucun niveau trouvé. <Link to="/niveaux">Ajouter</Link></td></tr>
                ) : filteredLevels.map(l => (
                  editId === l.id ? (
                    <tr key={l.id} className="edit-inline-row">
                      <td colSpan={3}>
                        <div className="form-grid" style={{ margin: 0 }}>
                          <label className="field"><span>Nom</span><input value={editData.name} onChange={e => setEditData({...editData, name: e.target.value})} /></label>
                          <label className="field"><span>Ordre</span><input type="number" min={1} value={editData.order} onChange={e => setEditData({...editData, order: e.target.value})} /></label>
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
                      <td className="text-muted">{l.order}</td>
                      <td>
                        <RowActions>
                          <EditIconButton onClick={() => { setEditId(l.id); setEditData({ cycle_id: l.cycle_id, name: l.name, order: l.order }); }} />
                          <DeleteIconButton onClick={() => setConfirm({ type: 'level', id: l.id })} />
                        </RowActions>
                      </td>
                    </tr>
                  )
                ))}
              </tbody>
            </table>
          </div>
          <div className="table-footer-info">
            <span className="text-muted">{filteredLevels.length} résultat{filteredLevels.length !== 1 ? 's' : ''}</span>
          </div>
        </div>
      )}

      {/* ——— Table Périodes ——— */}
      {tab === 'periodes' && (
        <div className="dash-panel glass-card dash-panel--table">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Cycle</th><th>Niveau</th><th>Période</th><th>Type</th><th>Ordre</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filteredPeriods.length === 0 ? (
                  <tr><td colSpan={6} className="empty-msg">Aucune période trouvée. <Link to="/periodes">Ajouter</Link></td></tr>
                ) : filteredPeriods.map(p => {
                  const lvl = levels.find(l => l.id === p.level_id);
                  return (
                    editId === p.id ? (
                      <tr key={p.id} className="edit-inline-row">
                        <td colSpan={5}>
                          <div className="form-grid" style={{ margin: 0 }}>
                            <label className="field"><span>Nom</span><input value={editData.name} onChange={e => setEditData({...editData, name: e.target.value})} /></label>
                            <label className="field"><span>Type</span>
                              <select value={editData.type} onChange={e => setEditData({...editData, type: e.target.value})}>
                                <option value="semester">Semestre</option>
                                <option value="trimester">Trimestre</option>
                              </select>
                            </label>
                            <label className="field"><span>Ordre</span><input type="number" min={1} value={editData.order} onChange={e => setEditData({...editData, order: e.target.value})} /></label>
                          </div>
                        </td>
                        <td>
                          <RowActions>
                            <button type="button" className="btn btn--primary btn--sm" onClick={() => handleSave('period', p.id, editData)}>OK</button>
                            <button type="button" className="btn btn--ghost btn--sm" onClick={resetEdit}>✕</button>
                          </RowActions>
                        </td>
                      </tr>
                    ) : (
                      <tr key={p.id}>
                        <td>{getCycleName(lvl?.cycle_id)}</td>
                        <td>{getLevelName(p.level_id)}</td>
                        <td><strong>{p.name}</strong></td>
                        <td><span className="badge badge--muted">{p.type === 'semester' ? 'Semestre' : 'Trimestre'}</span></td>
                        <td className="text-muted">{p.order}</td>
                        <td>
                          <RowActions>
                            <EditIconButton onClick={() => { setEditId(p.id); setEditData({ level_id: p.level_id, name: p.name, type: p.type, order: p.order }); }} />
                            <DeleteIconButton onClick={() => setConfirm({ type: 'period', id: p.id })} />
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
            <span className="text-muted">{filteredPeriods.length} résultat{filteredPeriods.length !== 1 ? 's' : ''}</span>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.type === 'cycle' ? 'Supprimer le cycle' : confirm?.type === 'level' ? 'Supprimer le niveau' : 'Supprimer la période'}
        message="Cette action est irréversible. Confirmer ?"
        onCancel={() => setConfirm(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
