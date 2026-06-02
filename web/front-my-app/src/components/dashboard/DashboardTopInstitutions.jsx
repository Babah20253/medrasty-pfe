import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMedrasty } from '../../context/MedrastyContext';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../ConfirmDialog';
import {
  ActiveToggleButton,
  DeleteIconButton,
  EditIconButton,
  RowActions,
} from '../actions/RowActionButtons';
import GlassCard from '../GlassCard';

const TYPE_LABEL = { school: 'École', university: 'Université' };

export default function DashboardTopInstitutions() {
  const { institutions, deleteInstitution, toggleInstitutionActive, updateInstitution } =
    useMedrasty();
  const { addToast } = useToast();

  const [confirmId, setConfirmId] = useState(null);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(null);

  const top10 = useMemo(
    () => [...institutions].sort((a, b) => a.id - b.id).slice(0, 10),
    [institutions]
  );

  const startEdit = (inst) => {
    setEditId(inst.id);
    setForm({
      name: inst.name,
      code: inst.code,
      address: inst.address,
      phone: inst.phone,
      director_name: inst.director_name,
    });
  };

  const saveEdit = () => {
    updateInstitution(editId, form);
    addToast('Institution mise à jour.');
    setEditId(null);
    setForm(null);
  };

  return (
    <div className="dash-panel glass-card dash-panel--table">
      <div className="dash-panel__head dash-panel__head--actions">
        <div>
          <h3>10 plus grandes institutions du système</h3>
          <p className="dash-panel__sub">Détail des institutions enregistrées dans le système</p>
        </div>
        <Link to="/institutions" className="btn btn--ghost btn--sm">
          Voir toutes →
        </Link>
      </div>

      {editId && form && (
        <GlassCard className="edit-panel" style={{ margin: '1rem 0' }}>
          <h4 style={{ marginBottom: '1rem', fontWeight: 600 }}>Modifier l&apos;institution</h4>
          <div className="form-grid">
            <label className="field">
              <span>Nom</span>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Code</span>
              <input
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Adresse</span>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Directeur</span>
              <input
                value={form.director_name}
                onChange={(e) => setForm({ ...form, director_name: e.target.value })}
              />
            </label>
          </div>
          <div className="wizard-actions">
            <button type="button" className="btn btn--ghost" onClick={() => setEditId(null)}>
              Annuler
            </button>
            <button type="button" className="btn btn--primary" onClick={saveEdit}>
              Enregistrer
            </button>
          </div>
        </GlassCard>
      )}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Nom institution</th>
              <th>Code</th>
              <th>Type</th>
              <th>Statut</th>
              <th>Nb élèves</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {top10.length === 0 ? (
              <tr>
                <td colSpan={7} className="empty-msg">
                  Aucune institution.{' '}
                  <Link to="/institution">Créer une institution</Link>
                </td>
              </tr>
            ) : (
              top10.map((inst) => (
                <tr key={inst.id}>
                  <td className="text-muted">#{inst.id}</td>
                  <td>
                    <div className="inst-name-cell">
                      {inst.logo?.startsWith('data:') ? (
                        <img src={inst.logo} alt="" className="inst-logo-img" />
                      ) : (
                        <span className="inst-name-cell__logo">{inst.logo || '🏢'}</span>
                      )}
                      <span className="inst-name-cell__text">{inst.name}</span>
                    </div>
                  </td>
                  <td>
                    <code className="code-tag">{inst.code}</code>
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        inst.type === 'school' ? 'badge--school' : 'badge--univ'
                      }`}
                    >
                      {TYPE_LABEL[inst.type] || inst.type}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${inst.is_active ? 'badge--ok' : 'badge--off'}`}>
                      {inst.is_active ? 'Actif' : 'Inactif'}
                    </span>
                  </td>
                  <td className="text-muted">—</td>
                  <td>
                    <RowActions>
                      <EditIconButton onClick={() => startEdit(inst)} />
                      <ActiveToggleButton
                        active={inst.is_active}
                        onClick={() => {
                          toggleInstitutionActive(inst.id);
                          addToast(
                            inst.is_active ? 'Institution désactivée.' : 'Institution réactivée.'
                          );
                        }}
                      />
                      <DeleteIconButton onClick={() => setConfirmId(inst.id)} />
                    </RowActions>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={!!confirmId}
        title="Supprimer l'institution"
        message="Cette action est irréversible. Confirmer la suppression ?"
        onCancel={() => setConfirmId(null)}
        onConfirm={() => {
          deleteInstitution(confirmId);
          addToast('Institution supprimée.');
          setConfirmId(null);
        }}
      />
    </div>
  );
}
