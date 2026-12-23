import React, { useMemo, useState } from 'react';
import { useManager } from '../../context/ManagerContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import { DeleteIconButton, EditIconButton, RowActions } from '../../components/actions/RowActionButtons';

export default function ClassesPage() {
  const { t } = useLanguage();
  const {
    levels,
    sections,
    students,
    addLevel,
    updateLevel,
    deleteLevel,
    addSection,
    updateSection,
    deleteSection,
  } = useManager();
  const { addToast } = useToast();

  const [levelForm, setLevelForm] = useState({ name: '', order: levels.length + 1, school_cycle: 'college' });
  const [sectionForm, setSectionForm] = useState({
    name: '',
    level_id: levels[0]?.id || '',
    capacity: 35,
  });
  const [editLevelId, setEditLevelId] = useState(null);
  const [editSectionId, setEditSectionId] = useState(null);
  const [deleteLevelId, setDeleteLevelId] = useState(null);
  const [deleteSectionId, setDeleteSectionId] = useState(null);
  const [selectedSectionId, setSelectedSectionId] = useState(null);

  const selectedSection = sections.find((s) => s.id === selectedSectionId);
  const sectionStudents = useMemo(
    () => students.filter((s) => s.section_id === selectedSectionId),
    [students, selectedSectionId]
  );

  const sectionStudentColumns = useMemo(() => [
    { key: 'matricule', label: t('common.matricule') },
    { key: 'name', label: t('common.student'), render: (r) => `${r.first_name} ${r.last_name}` },
    { key: 'gender', label: t('common.gender') },
    { key: 'parent_phone', label: t('common.parentPhone') },
  ], [t]);

  const SCHOOL_CYCLES = useMemo(() => [
    { value: 'primary',     label: t('manager.classesPage.cyclePrimary') },
    { value: 'college',     label: t('manager.classesPage.cycleCollege') },
    { value: 'high_school', label: t('manager.classesPage.cycleLycee') },
    { value: 'university',  label: t('manager.classesPage.cycleUniversity') },
  ], [t]);

  const [savingLevel, setSavingLevel] = useState(false);
  const [savingSection, setSavingSection] = useState(false);

  const submitLevel = async (e) => {
    e.preventDefault();
    if (!levelForm.name.trim()) return;
    setSavingLevel(true);
    try {
      if (editLevelId) {
        await updateLevel(editLevelId, levelForm);
        addToast(t('manager.classesPage.levelUpdated'));
        setEditLevelId(null);
      } else {
        await addLevel(levelForm);
        addToast(t('manager.classesPage.levelAdded'));
      }
      setLevelForm({ name: '', order: levels.length + 2, school_cycle: 'college' });
    } catch (err) {
      addToast(err?.message || t('manager.classesPage.levelError'), 'error');
    } finally {
      setSavingLevel(false);
    }
  };

  const submitSection = async (e) => {
    e.preventDefault();
    if (!sectionForm.name.trim() || !sectionForm.level_id) return;
    setSavingSection(true);
    try {
      if (editSectionId) {
        await updateSection(editSectionId, sectionForm);
        addToast(t('manager.classesPage.classUpdated'));
        setEditSectionId(null);
      } else {
        await addSection(sectionForm);
        addToast(t('manager.classesPage.classCreated'));
      }
      setSectionForm({ name: '', level_id: levels[0]?.id || '', capacity: 35 });
    } catch (err) {
      addToast(err?.message || t('manager.classesPage.classError'), 'error');
    } finally {
      setSavingSection(false);
    }
  };

  const levelColumns = useMemo(() => [
    { key: 'name', label: `${t('common.level')} / ${t('ui.comp.step')}` },
    { key: 'order', label: t('common.order') },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (r) => (
        <RowActions className="table-actions">
          <EditIconButton onClick={() => { setEditLevelId(r.id); setLevelForm({ name: r.name, order: r.order }); }} />
          <DeleteIconButton onClick={() => setDeleteLevelId(r.id)} />
        </RowActions>
      ),
    },
  ], [t]);

  const sectionColumns = useMemo(() => [
    { key: 'name', label: t('common.class') },
    { key: 'level', label: t('common.level'), render: (r) => levels.find((l) => l.id === r.level_id)?.name || '—' },
    { key: 'capacity', label: t('common.capacity') },
    { key: 'enrolled', label: t('common.enrolled'), render: (r) => students.filter((s) => s.section_id === r.id).length },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (r) => (
        <RowActions className="table-actions">
          <EditIconButton onClick={() => { setEditSectionId(r.id); setSectionForm({ name: r.name, level_id: r.level_id, capacity: r.capacity }); }} />
          <DeleteIconButton onClick={() => setDeleteSectionId(r.id)} />
        </RowActions>
      ),
    },
  ], [t, levels, students]);

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('manager.classesPage.title')}</h1>
        <p className="page-header__sub">{t('manager.classesPage.subtitle')}</p>
      </header>

      <div className="two-col-layout">
        <GlassCard className="form-card">
          <h2>{t('manager.classesPage.levelsCard')}</h2>
          <form className="form-grid form-grid--compact" onSubmit={submitLevel}>
            <label className="field">
              <span>{t('manager.classesPage.labelLabel')}</span>
              <input
                value={levelForm.name}
                onChange={(e) => setLevelForm({ ...levelForm, name: e.target.value })}
                placeholder={t('manager.classesPage.labelPlaceholder')}
              />
            </label>
            <label className="field">
              <span>{t('common.order')}</span>
              <input type="number" value={levelForm.order} onChange={(e) => setLevelForm({ ...levelForm, order: e.target.value })} />
            </label>
            <label className="field">
              <span>{t('manager.classesPage.cycleLabel')}</span>
              <select value={levelForm.school_cycle} onChange={(e) => setLevelForm({ ...levelForm, school_cycle: e.target.value })}>
                {SCHOOL_CYCLES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </label>
            <button type="submit" className="btn btn--primary" disabled={savingLevel}>
              {savingLevel ? '...' : editLevelId ? t('common.update') : t('manager.classesPage.addLevel')}
            </button>
          </form>
          <DataTable columns={levelColumns} rows={levels} emptyMessage={t('common.noLevels')} />
        </GlassCard>

        <GlassCard className="form-card">
          <h2>{t('manager.classesPage.classesCard')}</h2>
          <form className="form-grid form-grid--compact" onSubmit={submitSection}>
            <label className="field">
              <span>{t('manager.classesPage.classNameLabel')}</span>
              <input
                value={sectionForm.name}
                onChange={(e) => setSectionForm({ ...sectionForm, name: e.target.value })}
                placeholder={t('manager.classesPage.classNamePlaceholder')}
              />
            </label>
            <label className="field">
              <span>{t('manager.classesPage.levelLabel')}</span>
              <select value={sectionForm.level_id} onChange={(e) => setSectionForm({ ...sectionForm, level_id: e.target.value })}>
                {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </label>
            <label className="field">
              <span>{t('common.capacity')}</span>
              <input type="number" value={sectionForm.capacity} onChange={(e) => setSectionForm({ ...sectionForm, capacity: e.target.value })} />
            </label>
            <button type="submit" className="btn btn--primary" disabled={savingSection}>
              {savingSection ? '...' : editSectionId ? t('common.update') : t('manager.classesPage.createClass')}
            </button>
          </form>
          <DataTable
            columns={sectionColumns}
            rows={sections}
            emptyMessage={t('common.noClasses')}
            onRowClick={(row) => setSelectedSectionId(row.id)}
            getRowClassName={(row) => (row.id === selectedSectionId ? 'data-table__row--selected' : '')}
          />
          {selectedSection && (
            <GlassCard className="form-card" style={{ marginTop: '1rem' }}>
              <div className="dash-panel__head dash-panel__head--actions">
                <h3>
                  {t('manager.classesPage.studentsInClass')} — {selectedSection.name}
                  <span className="text-muted" style={{ fontWeight: 400, marginInlineStart: '0.5rem' }}>
                    ({sectionStudents.length})
                  </span>
                </h3>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setSelectedSectionId(null)}>
                  {t('common.close')}
                </button>
              </div>
              <DataTable columns={sectionStudentColumns} rows={sectionStudents} emptyMessage={t('common.noStudents')} />
            </GlassCard>
          )}
        </GlassCard>
      </div>

      <ConfirmDialog
        open={Boolean(deleteLevelId)}
        title={t('manager.classesPage.deleteLevel')}
        message={t('manager.classesPage.deleteLevelMsg')}
        onConfirm={async () => {
          try { await deleteLevel(deleteLevelId); addToast(t('manager.classesPage.levelDeleted')); }
          catch (err) { addToast(err?.message || t('common.error'), 'error'); }
          setDeleteLevelId(null);
        }}
        onCancel={() => setDeleteLevelId(null)}
      />
      <ConfirmDialog
        open={Boolean(deleteSectionId)}
        title={t('manager.classesPage.deleteClass')}
        message={t('manager.classesPage.deleteClassMsg')}
        onConfirm={async () => {
          try { await deleteSection(deleteSectionId); addToast(t('manager.classesPage.classDeleted')); }
          catch (err) { addToast(err?.message || t('common.error'), 'error'); }
          setDeleteSectionId(null);
        }}
        onCancel={() => setDeleteSectionId(null)}
      />
    </div>
  );
}
