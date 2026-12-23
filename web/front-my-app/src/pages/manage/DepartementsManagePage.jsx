import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useMedrasty } from '../../context/MedrastyContext';
import { useToast } from '../../context/ToastContext';
import UniversitySelect from './UniversitySelect';
import GlassCard from '../../components/GlassCard';
import { DeleteIconButton } from '../../components/actions/RowActionButtons';

function ImpactModal({ target, onConfirm, onCancel, loading, t, impactLabels }) {
  if (!target) return null;
  const entries = Object.entries(target.impact || {}).filter(([, v]) => v > 0);
  return (
    <div className="cdialog-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="cdialog">
        <div className="cdialog__icon-wrap cdialog__icon-wrap--danger">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
        </div>
        <h3 className="cdialog__title">{t('depts.deleteTitle')} « {target.name} » ?</h3>
        {entries.length > 0 ? (
          <>
            <p className="cdialog__message">{t('depts.deleteWillRemove')}</p>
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
          <p className="cdialog__message">{t('depts.deleteNoData')}</p>
        )}
        <div className="cdialog__actions">
          <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={loading}>{t('common.cancel')}</button>
          <button type="button" className="btn btn--danger" onClick={onConfirm} disabled={loading}>
            {loading ? t('depts.deleting') : t('depts.deleteAll')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DepartementsManagePage() {
  const { t } = useLanguage();
  const {
    onboardingUniversityId,
    setOnboardingUniversityId,
    departments,
    specialities,
    getImpact,
    addDepartment,
    deleteDepartment,
    addSpeciality,
    deleteSpeciality,
  } = useMedrasty();
  const { addToast } = useToast();
  const [univId, setUnivId] = useState(onboardingUniversityId || '');
  const [deptForm, setDeptForm] = useState({ name: '', code: '' });
  const [specForm, setSpecForm] = useState({ department_id: '', name: '', code: '' });
  const [impactTarget, setImpactTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  const IMPACT_LABELS = {
    specialties: t('depts.impactSpecialties'),
    classes: t('depts.impactClasses'),
    students: t('depts.impactStudents'),
    structured_subjects: t('depts.impactSubjects'),
    academic_modules: t('depts.impactModules'),
  };

  const activeUniv = univId || onboardingUniversityId;
  const depts = departments.filter((d) => d.institution_id === activeUniv || d.institution_id === Number(activeUniv));

  const requestDelete = async (type, id, name) => {
    const resource = type === 'dept' ? 'university-departments' : 'department-specialties';
    try {
      const impact = await getImpact(resource, id);
      setImpactTarget({ type, id, name, impact });
    } catch {
      setImpactTarget({ type, id, name, impact: {} });
    }
  };

  const handleForceDelete = async () => {
    if (!impactTarget) return;
    setDeleting(true);
    try {
      if (impactTarget.type === 'dept') {
        await deleteDepartment(impactTarget.id, true);
        addToast(t('depts.deptDeleted'));
      } else {
        await deleteSpeciality(impactTarget.id, true);
        addToast(t('depts.specDeleted'));
      }
      setImpactTarget(null);
    } catch (err) {
      addToast(err.message || t('depts.deleteError'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const saveDept = async () => {
    if (!activeUniv || !deptForm.name.trim()) return;
    setSaving(true);
    try {
      await addDepartment({ ...deptForm, institution_id: activeUniv });
      addToast(t('depts.deptAdded'));
      setDeptForm({ name: '', code: '' });
    } catch (err) {
      addToast(err.message || t('depts.deptAddError'));
    } finally {
      setSaving(false);
    }
  };

  const saveSpec = async () => {
    if (!specForm.department_id || !specForm.name.trim()) return;
    setSaving(true);
    try {
      await addSpeciality(specForm);
      addToast(t('depts.specAdded'));
      setSpecForm({ department_id: '', name: '', code: '' });
    } catch (err) {
      addToast(err.message || t('depts.specAddError'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('depts.title')}</h1>
        <p className="page-header__sub">
          {t('depts.subtitle')}{' '}
          <Link to="/admin/departements-liste">{t('depts.viewList') || 'Voir la liste des départements'}</Link>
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
              <h2>{t('depts.addDeptTitle')}</h2>
              <div className="form-grid">
                <label className="field">
                  <span>{t('common.name')}</span>
                  <input
                    value={deptForm.name}
                    onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>{t('common.code')}</span>
                  <input
                    value={deptForm.code}
                    onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
                  />
                </label>
              </div>
              <button type="button" className="btn btn--primary" onClick={saveDept} disabled={saving}>
                {saving ? t('common.saving') : t('common.save')}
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
                    <DeleteIconButton onClick={() => requestDelete('dept', d.id, d.name)} />
                  </div>
                  <ul className="spec-list">
                    {specs.map((s) => (
                      <li key={s.id}>
                        {s.name} [{s.code}]
                        <DeleteIconButton onClick={() => requestDelete('spec', s.id, s.name)} />
                      </li>
                    ))}
                  </ul>
                  <div className="inline-add">
                    <select
                      value={specForm.department_id === d.id ? d.id : ''}
                      onChange={() => setSpecForm({ ...specForm, department_id: d.id })}
                    >
                      <option value="">{t('depts.addSpecPlaceholder')}</option>
                      <option value={d.id}>{t('depts.selectDept')} {d.name}</option>
                    </select>
                    {specForm.department_id === d.id && (
                      <>
                        <input
                          placeholder={t('depts.specNamePlaceholder')}
                          value={specForm.name}
                          onChange={(e) => setSpecForm({ ...specForm, name: e.target.value })}
                        />
                        <input
                          placeholder={t('depts.codePlaceholder')}
                          value={specForm.code}
                          onChange={(e) => setSpecForm({ ...specForm, code: e.target.value })}
                        />
                        <button type="button" className="btn btn--sm btn--primary" onClick={saveSpec} disabled={saving}>
                          {saving ? '...' : t('common.save')}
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
