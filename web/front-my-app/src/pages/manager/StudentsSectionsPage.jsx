import React, { useMemo, useState } from 'react';
import { useManager } from '../../context/ManagerContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import { DeleteIconButton, EditIconButton, RowActions } from '../../components/actions/RowActionButtons';

export default function StudentsSectionsPage() {
  const { t } = useLanguage();
  const {
    students,
    sections,
    levels,
    transferRequests,
    globalSearch,
    addStudent,
    updateStudent,
    deleteStudent,
    transferStudent,
    approveTransferRequest,
    rejectTransferRequest,
  } = useManager();
  const { addToast } = useToast();

  const [tab, setTab] = useState('students');
  const [form, setForm] = useState({ matricule: '', first_name: '', last_name: '', section_id: '', parent_phone: '', birth_date: '', gender: 'M' });
  const [editId, setEditId] = useState(null);
  const [transferId, setTransferId] = useState(null);
  const [transferSection, setTransferSection] = useState('');
  const [deleteId, setDeleteId] = useState(null);
  const [selectedSectionId, setSelectedSectionId] = useState(null);

  const selectedSection = sections.find((s) => s.id === selectedSectionId);
  const sectionStudents = useMemo(() => students.filter((s) => s.section_id === selectedSectionId), [students, selectedSectionId]);

  const sectionStudentColumns = useMemo(() => [
    { key: 'matricule', label: t('common.matricule') },
    { key: 'name', label: t('common.student'), render: (r) => `${r.first_name} ${r.last_name}` },
    { key: 'gender', label: t('common.gender') },
    { key: 'parent_phone', label: t('common.parentPhone') },
  ], [t]);

  const q = globalSearch.trim().toLowerCase();
  const filteredStudents = useMemo(() => students.filter((s) => {
    if (!q) return true;
    const sec = sections.find((x) => x.id === s.section_id);
    const hay = `${s.matricule} ${s.first_name} ${s.last_name} ${sec?.name || ''}`.toLowerCase();
    return hay.includes(q);
  }), [students, sections, q]);

  const sectionName = (id) => sections.find((s) => s.id === id)?.name || '—';
  const levelName = (levelId) => levels.find((l) => l.id === levelId)?.name || '—';

  const resetForm = () => {
    setForm({ matricule: '', first_name: '', last_name: '', section_id: sections[0]?.id || '', parent_phone: '', birth_date: '', gender: 'M' });
    setEditId(null);
  };

  const submitStudent = (e) => {
    e.preventDefault();
    if (!form.matricule.trim() || !form.first_name.trim() || !form.section_id) {
      addToast(t('manager.studentsPage.studentRequired'), 'error');
      return;
    }
    if (editId) {
      updateStudent(editId, form);
      addToast(t('manager.studentsPage.studentUpdated'));
    } else {
      addStudent(form);
      addToast(t('manager.studentsPage.studentAdded'));
    }
    resetForm();
  };

  const startEdit = (row) => {
    setEditId(row.id);
    setForm({ matricule: row.matricule, first_name: row.first_name, last_name: row.last_name, section_id: row.section_id, parent_phone: row.parent_phone, birth_date: row.birth_date, gender: row.gender });
    setTab('students');
  };

  const confirmTransfer = () => {
    if (!transferId || !transferSection) return;
    transferStudent(transferId, transferSection);
    addToast(t('manager.studentsPage.transferDone'));
    setTransferId(null);
    setTransferSection('');
  };

  const studentColumns = useMemo(() => [
    { key: 'matricule', label: t('common.matricule') },
    { key: 'name', label: t('common.student'), render: (r) => `${r.first_name} ${r.last_name}` },
    { key: 'section', label: t('common.class'), render: (r) => sectionName(r.section_id) },
    { key: 'parent_phone', label: t('common.parentPhone') },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (r) => (
        <RowActions className="table-actions">
          <EditIconButton onClick={() => startEdit(r)} />
          <button type="button" className="btn btn--sm btn--primary" onClick={() => { setTransferId(r.id); setTransferSection(String(r.section_id)); }}>
            {t('common.transfer')}
          </button>
          <DeleteIconButton onClick={() => setDeleteId(r.id)} />
        </RowActions>
      ),
    },
  ], [t, sections]);

  const sectionColumns = useMemo(() => [
    { key: 'name', label: t('common.class') },
    { key: 'level', label: t('common.level'), render: (r) => levelName(r.level_id) },
    { key: 'capacity', label: t('common.capacity') },
    { key: 'count', label: t('common.effectif'), render: (r) => students.filter((s) => s.section_id === r.id).length },
  ], [t, levels, students]);

  const pendingTransfers = transferRequests.filter((tr) => tr.status === 'pending');

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('manager.studentsPage.title')}</h1>
        <p className="page-header__sub">{t('manager.studentsPage.subtitle')}</p>
      </header>

      <div className="tabs">
        <button type="button" className={`tabs__btn ${tab === 'students' ? 'tabs__btn--active' : ''}`} onClick={() => setTab('students')}>
          {t('manager.studentsPage.tabStudents')}
        </button>
        <button type="button" className={`tabs__btn ${tab === 'sections' ? 'tabs__btn--active' : ''}`} onClick={() => setTab('sections')}>
          {t('manager.studentsPage.tabSections')}
        </button>
        <button type="button" className={`tabs__btn ${tab === 'transfers' ? 'tabs__btn--active' : ''}`} onClick={() => setTab('transfers')}>
          {t('manager.studentsPage.tabTransfers')} ({pendingTransfers.length})
        </button>
      </div>

      {tab === 'students' && (
        <>
          <GlassCard className="form-card">
            <h2>{editId ? t('manager.studentsPage.editStudent') : t('manager.studentsPage.addOrUpdate')}</h2>
            <form className="form-grid" onSubmit={submitStudent}>
              <label className="field"><span>{t('common.matricule')}</span><input value={form.matricule} onChange={(e) => setForm({ ...form, matricule: e.target.value })} /></label>
              <label className="field"><span>{t('common.firstName')}</span><input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} /></label>
              <label className="field"><span>{t('common.lastName')}</span><input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} /></label>
              <label className="field">
                <span>{t('common.class')}</span>
                <select value={form.section_id} onChange={(e) => setForm({ ...form, section_id: e.target.value })}>
                  {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
              <label className="field"><span>{t('common.parentPhone')}</span><input value={form.parent_phone} onChange={(e) => setForm({ ...form, parent_phone: e.target.value })} /></label>
              <label className="field"><span>{t('common.birthDate')}</span><input type="date" value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} /></label>
              <div className="form-actions">
                <button type="submit" className="btn btn--primary">{editId ? t('common.save') : t('common.add')}</button>
                {editId && <button type="button" className="btn btn--ghost" onClick={resetForm}>{t('common.cancel')}</button>}
              </div>
            </form>
          </GlassCard>
          <DataTable columns={studentColumns} rows={filteredStudents} emptyMessage={t('manager.studentsPage.noStudentsFound')} />
        </>
      )}

      {tab === 'sections' && (
        <>
          <p className="page-header__sub" style={{ marginTop: 0, marginBottom: '1rem' }}>
            {t('manager.studentsPage.clickForList')}
          </p>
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
                  {t('manager.studentsPage.studentsIn')} — {selectedSection.name}
                  <span className="text-muted" style={{ fontWeight: 400, marginInlineStart: '0.5rem' }}>({sectionStudents.length})</span>
                </h3>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setSelectedSectionId(null)}>{t('common.close')}</button>
              </div>
              <DataTable columns={sectionStudentColumns} rows={sectionStudents} emptyMessage={t('manager.studentsPage.noStudentsInClass')} />
            </GlassCard>
          )}
        </>
      )}

      {tab === 'transfers' && (
        <GlassCard>
          {pendingTransfers.length === 0 ? (
            <p className="empty-msg">{t('common.noRequests')}</p>
          ) : (
            <ul className="transfer-list">
              {pendingTransfers.map((tr) => {
                const st = students.find((s) => s.id === tr.student_id);
                return (
                  <li key={tr.id} className="transfer-list__item">
                    <div>
                      <strong>{st?.first_name} {st?.last_name}</strong>
                      <p>{sectionName(tr.from_section_id)} <span className="dir-flip">→</span> {sectionName(tr.to_section_id)}</p>
                      <em>{tr.reason}</em>
                    </div>
                    <div className="table-actions">
                      <button type="button" className="btn btn--primary btn--sm" onClick={() => { approveTransferRequest(tr.id); addToast(t('manager.studentsPage.transferApproved')); }}>
                        {t('common.approve')}
                      </button>
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => { rejectTransferRequest(tr.id); addToast(t('manager.studentsPage.transferRejected')); }}>
                        {t('common.reject')}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </GlassCard>
      )}

      {transferId && (
        <div className="dialog-overlay" role="dialog">
          <div className="dialog glass-card">
            <h3>{t('manager.studentsPage.transferDest')}</h3>
            <select className="field-select-full" value={transferSection} onChange={(e) => setTransferSection(e.target.value)}>
              {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <div className="dialog-actions">
              <button type="button" className="btn btn--ghost" onClick={() => setTransferId(null)}>{t('common.cancel')}</button>
              <button type="button" className="btn btn--primary" onClick={confirmTransfer}>{t('manager.studentsPage.confirmTransfer')}</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title={t('manager.studentsPage.deleteStudentTitle')}
        message={t('common.irreversible')}
        onConfirm={() => { deleteStudent(deleteId); addToast(t('manager.studentsPage.studentDeleted')); setDeleteId(null); }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
