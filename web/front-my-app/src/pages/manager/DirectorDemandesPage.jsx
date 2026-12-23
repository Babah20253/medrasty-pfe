import React, { useMemo, useState } from 'react';
import { useManager } from '../../context/ManagerContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import DataTable from '../../components/DataTable';
import ConfirmDialog from '../../components/ConfirmDialog';
import { ViewIconButton, RowActions } from '../../components/actions/RowActionButtons';
import { dateLocale } from '../../i18n/dateLocale';

/* ——— Helpers ——— */
const STATUS_CLASS  = { pending: 'status-pill--warning', approved: 'status-pill--active', rejected: 'status-pill--inactive' };

function StatusBadge({ status }) {
  const { t } = useLanguage();
  const STATUS_LABELS = {
    pending: t('common.pending'),
    approved: t('common.approved'),
    rejected: t('common.rejected'),
  };
  return (
    <span className={`status-pill ${STATUS_CLASS[status] || 'status-pill--warning'}`}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}

function fmt(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString(dateLocale());
}

/* ——— Detail modal ——— */
function DetailModal({ request, isUniversity, onClose }) {
  const { t } = useLanguage();
  if (!request) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box glass-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-box__header">
          <h3>{t('manager.demandesPage.detailTitle')}</h3>
          <button type="button" className="btn-icon" onClick={onClose} aria-label={t('common.close')}>✕</button>
        </div>
        <div className="modal-box__body">
          <dl className="detail-list">
            <div className="detail-list__row">
              <dt>{t('manager.demandesPage.detailStudent')}</dt>
              <dd>{request._studentName}</dd>
            </div>
            <div className="detail-list__row">
              <dt>{isUniversity ? t('manager.demandesPage.detailOldSpecialty') : t('manager.demandesPage.detailOldClass')}</dt>
              <dd>{request._fromName}</dd>
            </div>
            <div className="detail-list__row">
              <dt>{isUniversity ? t('manager.demandesPage.detailNewSpecialty') : t('manager.demandesPage.detailNewClass')}</dt>
              <dd>{request._toName}</dd>
            </div>
            <div className="detail-list__row">
              <dt>{t('manager.demandesPage.colReason')}</dt>
              <dd>{request.reason || '—'}</dd>
            </div>
            <div className="detail-list__row">
              <dt>{t('common.status')}</dt>
              <dd><StatusBadge status={request.status} /></dd>
            </div>
            <div className="detail-list__row">
              <dt>{t('common.date')}</dt>
              <dd>{fmt(request.created_at)}</dd>
            </div>
          </dl>
        </div>
        <div className="modal-box__footer">
          <button type="button" className="btn btn--ghost" onClick={onClose}>{t('common.close')}</button>
        </div>
      </div>
    </div>
  );
}

/* ——— Action buttons ——— */
function ApproveButton({ onClick }) {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      className="btn btn--success btn--sm"
      onClick={(e) => { e.stopPropagation(); onClick(); }}
    >
      {t('manager.demandesPage.approveBtn')}
    </button>
  );
}

function RejectButton({ onClick }) {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      className="btn btn--danger btn--sm"
      onClick={(e) => { e.stopPropagation(); onClick(); }}
    >
      {t('manager.demandesPage.rejectBtn')}
    </button>
  );
}

/* ——— Page ——— */
export default function DirectorDemandesPage() {
  const {
    school, students, sections, universityStats,
    transferRequests, specialtyRequests,
    approveTransferRequest, rejectTransferRequest,
    approveSpecialtyRequest, rejectSpecialtyRequest,
  } = useManager();
  const { addToast } = useToast();
  const { t } = useLanguage();

  const isUniversity = school?.type === 'university';

  const [viewRequest, setViewRequest] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);

  /* ——— Résolution des IDs → noms (API retourne des IDs bruts) ——— */

  /* Index étudiant : id → full_name */
  const studentIndex = useMemo(() => {
    const map = {};
    students.forEach((s) => { map[s.id] = s.full_name || s.name || t('ui.fallback.student', { id: s.id }); });
    return map;
  }, [students, t]);

  /* Index classe : id → name */
  const classIndex = useMemo(() => {
    const map = {};
    sections.forEach((s) => { map[s.id] = s.name || t('ui.fallback.class', { id: s.id }); });
    return map;
  }, [sections, t]);

  /* Index spécialité : specialty_id → name (depuis universityStats) */
  const specialtyIndex = useMemo(() => {
    const map = {};
    (universityStats?.departments || []).forEach((dept) => {
      (dept.specialties || []).forEach((sp) => {
        map[sp.specialty_id] = sp.specialty_name || t('ui.fallback.specialty', { id: sp.specialty_id });
      });
    });
    return map;
  }, [universityStats, t]);

  /* ——— Enrichissement des demandes avec les noms résolus ——— */

  const enrichedTransfers = useMemo(() =>
    transferRequests
      .map((r) => ({
        ...r,
        _studentName: studentIndex[r.student_id] || t('ui.fallback.student', { id: r.student_id }),
        _fromName: classIndex[r.from_class_id]   || r.from_class_name || t('ui.fallback.class', { id: r.from_class_id }),
        _toName:   classIndex[r.to_class_id]     || r.to_class_name   || t('ui.fallback.class', { id: r.to_class_id }),
      }))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
  [transferRequests, studentIndex, classIndex, t]);

  const enrichedSpecialties = useMemo(() =>
    specialtyRequests
      .map((r) => ({
        ...r,
        _studentName: studentIndex[r.student_id]          || t('ui.fallback.student', { id: r.student_id }),
        _fromName: specialtyIndex[r.from_specialty_id]    || r.from_specialty_name || t('ui.fallback.specialty', { id: r.from_specialty_id }),
        _toName:   specialtyIndex[r.to_specialty_id]      || r.to_specialty_name   || t('ui.fallback.specialty', { id: r.to_specialty_id }),
      }))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
  [specialtyRequests, studentIndex, specialtyIndex, t]);

  /* ——— Colonnes communes ——— */
  const makeColumns = (fromLabel, toLabel) => [
    { key: '_studentName', label: t('manager.demandesPage.colStudent') },
    { key: '_fromName',    label: fromLabel   },
    { key: '_toName',      label: toLabel     },
    { key: 'reason',       label: t('manager.demandesPage.colReason'),    render: (r) => r.reason || '—' },
    { key: 'status',       label: t('common.status'),   render: (r) => <StatusBadge status={r.status} /> },
    { key: 'created_at',   label: t('common.date'),     render: (r) => fmt(r.created_at) },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (r) => (
        <RowActions>
          <ViewIconButton onClick={() => setViewRequest(r)} />
          {r.status === 'pending' && (
            <>
              <ApproveButton onClick={() => setConfirmAction({ type: 'approve', id: r.id })} />
              <RejectButton  onClick={() => setConfirmAction({ type: 'reject',  id: r.id })} />
            </>
          )}
        </RowActions>
      ),
    },
  ];

  const transferColumns  = useMemo(() => makeColumns(t('manager.demandesPage.colOldClass'), t('manager.demandesPage.colNewClass')), [t]);
  const specialtyColumns = useMemo(() => makeColumns(t('manager.demandesPage.colOldSpecialty'), t('manager.demandesPage.colNewSpecialty')), [t]);

  const pendingCount = isUniversity
    ? specialtyRequests.filter((r) => r.status === 'pending').length
    : transferRequests.filter((r) => r.status === 'pending').length;

  /* ——— Exécution approve / reject ——— */
  const executeAction = async () => {
    const { type, id } = confirmAction;
    try {
      if (isUniversity) {
        if (type === 'approve') await approveSpecialtyRequest(id);
        else await rejectSpecialtyRequest(id);
      } else {
        if (type === 'approve') await approveTransferRequest(id);
        else await rejectTransferRequest(id);
      }
      addToast(type === 'approve' ? t('manager.demandesPage.toastApproved') : t('manager.demandesPage.toastRejected'));
    } catch (err) {
      addToast(err?.message || t('manager.demandesPage.toastError'), 'error');
    }
    setConfirmAction(null);
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('manager.demandesPage.title')}</h1>
          <p className="page-header__sub">
            {isUniversity ? t('manager.demandesPage.subtitleSpecialty') : t('manager.demandesPage.subtitleClass')} —{' '}
            <strong>{pendingCount}</strong> {t('manager.demandesPage.pending')}
          </p>
        </div>
      </header>

      {isUniversity ? (
        <DataTable
          columns={specialtyColumns}
          rows={enrichedSpecialties}
          emptyMessage={t('manager.demandesPage.noSpecialtyRequests')}
        />
      ) : (
        <DataTable
          columns={transferColumns}
          rows={enrichedTransfers}
          emptyMessage={t('manager.demandesPage.noClassRequests')}
        />
      )}

      {viewRequest && (
        <DetailModal
          request={viewRequest}
          isUniversity={isUniversity}
          onClose={() => setViewRequest(null)}
        />
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.type === 'approve' ? t('manager.demandesPage.confirmApproveTitle') : t('manager.demandesPage.confirmRejectTitle')}
        message={
          confirmAction?.type === 'approve'
            ? t('manager.demandesPage.confirmApproveMsg')
            : t('manager.demandesPage.confirmRejectMsg')
        }
        onConfirm={executeAction}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
