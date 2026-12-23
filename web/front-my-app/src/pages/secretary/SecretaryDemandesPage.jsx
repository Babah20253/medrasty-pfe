import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSecretary } from '../../context/SecretaryContext';
import { useLanguage } from '../../context/LanguageContext';
import DataTable from '../../components/DataTable';

function StatusBadge({ status, t }) {
  const STATUS_CLASS  = { pending: 'status-pill--warning', approved: 'status-pill--active', rejected: 'status-pill--inactive' };
  const label = status === 'pending' ? t('common.pending') : status === 'approved' ? t('common.approved') : status === 'rejected' ? t('common.rejected') : status;
  return <span className={`status-pill ${STATUS_CLASS[status] || 'status-pill--warning'}`}>{label}</span>;
}

export default function SecretaryDemandesPage() {
  const { school, classChangeRequests, specialtyChangeRequests, students, sections } = useSecretary();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const isUniversity = school?.type === 'university';

  const studentIndex = useMemo(() => { const m = {}; students.forEach((s) => { m[s.id] = s.full_name; }); return m; }, [students]);
  const classIndex   = useMemo(() => { const m = {}; sections.forEach((s) => { m[s.id] = s.name; }); return m; }, [sections]);

  const ecoleRows = useMemo(() =>
    [...classChangeRequests].map((r) => ({
      ...r,
      _student: studentIndex[r.student_id] || `#${r.student_id}`,
      _from: classIndex[r.from_class_id] || r.from_class_name || '—',
      _to: classIndex[r.to_class_id] || r.to_class_name || '—',
    })).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
  [classChangeRequests, studentIndex, classIndex]);

  const univRows = useMemo(() =>
    [...specialtyChangeRequests].map((r) => ({
      ...r,
      _student: studentIndex[r.student_id] || `#${r.student_id}`,
      _from: r.from_specialty_name || '—',
      _to: r.to_specialty_name || '—',
    })).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
  [specialtyChangeRequests, studentIndex]);

  const ecoleColumns = useMemo(() => [
    { key: '_student', label: t('secretary.demandesPage.studentLabel') },
    { key: '_from', label: t('secretary.demandesPage.currentClass') },
    { key: '_to', label: t('secretary.demandesPage.newClass') },
    { key: 'status', label: t('common.status'), render: (r) => <StatusBadge status={r.status} t={t} /> },
  ], [t]);

  const univColumns = useMemo(() => [
    { key: '_student', label: t('secretary.demandesPage.studentUnivLabel') },
    { key: '_from', label: t('secretary.demandesPage.currentSpecialty') },
    { key: '_to', label: t('secretary.demandesPage.newSpecialty') },
    { key: 'status', label: t('common.status'), render: (r) => <StatusBadge status={r.status} t={t} /> },
  ], [t]);

  const pendingCount = isUniversity
    ? specialtyChangeRequests.filter((r) => r.status === 'pending').length
    : classChangeRequests.filter((r) => r.status === 'pending').length;

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('secretary.demandesPage.title')}</h1>
          <p className="page-header__sub"><strong>{pendingCount}</strong> {t('secretary.demandesPage.pendingCount')}</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={() => navigate('/secretary/demandes/creer')}>{t('secretary.demandesPage.newRequest')}</button>
      </header>

      <DataTable
        columns={isUniversity ? univColumns : ecoleColumns}
        rows={isUniversity ? univRows : ecoleRows}
        emptyMessage={t('secretary.demandesPage.noData')}
      />
    </div>
  );
}
