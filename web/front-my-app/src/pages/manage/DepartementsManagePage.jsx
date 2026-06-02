import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMedrasty } from '../../context/MedrastyContext';
import { useToast } from '../../context/ToastContext';
import UniversitySelect from './UniversitySelect';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import { DeleteIconButton } from '../../components/actions/RowActionButtons';

export default function DepartementsManagePage() {
  const {
    onboardingUniversityId,
    setOnboardingUniversityId,
    departments,
    specialities,
    addDepartment,
    deleteDepartment,
    addSpeciality,
    deleteSpeciality,
  } = useMedrasty();
  const { addToast } = useToast();
  const [univId, setUnivId] = useState(onboardingUniversityId || '');
  const [deptForm, setDeptForm] = useState({ name: '', code: '' });
  const [specForm, setSpecForm] = useState({ department_id: '', name: '', code: '' });
  const [confirm, setConfirm] = useState(null);

  const activeUniv = univId || onboardingUniversityId;
  const depts = departments.filter((d) => d.institution_id === activeUniv);

  const saveDept = () => {
    if (!activeUniv || !deptForm.name.trim()) return;
    addDepartment({ ...deptForm, institution_id: activeUniv });
    addToast('Département ajouté.');
    setDeptForm({ name: '', code: '' });
  };

  const saveSpec = () => {
    if (!specForm.department_id || !specForm.name.trim()) return;
    addSpeciality(specForm);
    addToast('Spécialité ajoutée.');
    setSpecForm({ department_id: '', name: '', code: '' });
  };

  return (
    <div className="page">
      <header className="page-header">
        <h1>Départements &amp; Spécialités</h1>
        <p className="page-header__sub">
          Gestion par université.{' '}
          <Link to="/onboarding/departements">Lancer l&apos;assistant nouvelle université</Link>
        </p>
      </header>

      <GlassCard className="form-section">
        <UniversitySelect
          value={activeUniv}
          onChange={(id) => {
            setUnivId(id);
            setOnboardingUniversityId(id);
          }}
        />
      </GlassCard>

      {activeUniv && (
        <>
          <div className="two-col">
            <GlassCard className="form-section">
              <h2>Ajouter un département</h2>
              <div className="form-grid">
                <label className="field">
                  <span>Nom</span>
                  <input
                    value={deptForm.name}
                    onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Code</span>
                  <input
                    value={deptForm.code}
                    onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
                  />
                </label>
              </div>
              <button type="button" className="btn btn--primary" onClick={saveDept}>
                Enregistrer
              </button>
            </GlassCard>
          </div>

          <div className="dept-tree">
            {depts.map((d) => {
              const specs = specialities.filter((s) => s.department_id === d.id);
              return (
                <GlassCard key={d.id} className="dept-block">
                  <div className="dept-block__head">
                    <h3>
                      {d.name} <code>{d.code}</code>
                    </h3>
                    <DeleteIconButton onClick={() => setConfirm({ type: 'dept', id: d.id })} />
                  </div>
                  <ul className="spec-list">
                    {specs.map((s) => (
                      <li key={s.id}>
                        {s.name} [{s.code}]
                        <DeleteIconButton onClick={() => setConfirm({ type: 'spec', id: s.id })} />
                      </li>
                    ))}
                  </ul>
                  <div className="inline-add">
                    <select
                      value={specForm.department_id === d.id ? d.id : ''}
                      onChange={() => setSpecForm({ ...specForm, department_id: d.id })}
                    >
                      <option value="">Ajouter spécialité à ce département</option>
                      <option value={d.id}>Sélectionner {d.name}</option>
                    </select>
                    {specForm.department_id === d.id && (
                      <>
                        <input
                          placeholder="Nom spécialité"
                          value={specForm.name}
                          onChange={(e) => setSpecForm({ ...specForm, name: e.target.value })}
                        />
                        <input
                          placeholder="Code"
                          value={specForm.code}
                          onChange={(e) => setSpecForm({ ...specForm, code: e.target.value })}
                        />
                        <button type="button" className="btn btn--sm btn--primary" onClick={saveSpec}>
                          Enregistrer
                        </button>
                      </>
                    )}
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </>
      )}

      <ConfirmDialog
        open={!!confirm}
        title="Supprimer"
        message="Confirmer la suppression ?"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm.type === 'dept') deleteDepartment(confirm.id);
          else deleteSpeciality(confirm.id);
          addToast('Supprimé.');
          setConfirm(null);
        }}
      />
    </div>
  );
}
