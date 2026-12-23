import React, { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useSecretary } from '../../context/SecretaryContext';
import { apiGet, apiPost } from '../../utils/api';
import GlassCard from '../../components/GlassCard';
import { dateLocale } from '../../i18n/dateLocale';

const STATUS_TABS = ['', 'pending', 'approved', 'rejected'];

const STATUS_BADGE = {
  pending:  { bg: '#fef3c7', color: '#92400e' },
  approved: { bg: '#dcfce7', color: '#15803d' },
  rejected: { bg: '#fee2e2', color: '#dc2626' },
};

function StatusBadge({ status, label }) {
  const style = STATUS_BADGE[status] || { bg: '#f3f4f6', color: '#374151' };
  return (
    <span style={{ fontSize: '0.78rem', fontWeight: 600, padding: '0.15rem 0.5rem', borderRadius: 99, background: style.bg, color: style.color }}>
      {label}
    </span>
  );
}

function ApproveModal({ request, onClose, onApproved, t }) {
  const [classes, setClasses] = useState([]);
  const [years, setYears] = useState([]);
  const [classId, setClassId] = useState('');
  const [yearId, setYearId] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const needsBirthDate = !request.birth_date;

  useEffect(() => {
    apiGet('/api/academics/classes/').then((d) => setClasses(Array.isArray(d) ? d : (d?.results ?? []))).catch(() => {});
    apiGet('/api/academics/academic-years/').then((d) => {
      const list = Array.isArray(d) ? d : (d?.results ?? []);
      setYears(list);
      const active = list.find((y) => y.is_active);
      if (active) setYearId(String(active.id));
    }).catch(() => {});
  }, []);

  const submit = async () => {
    if (!classId) { setError(t('secretary.enrollmentRequestsPage.classRequired')); return; }
    if (!yearId)  { setError(t('secretary.enrollmentRequestsPage.yearRequired'));  return; }
    if (needsBirthDate && !birthDate) { setError(t('secretary.enrollmentRequestsPage.birthDateRequired')); return; }
    setSubmitting(true);
    setError('');
    try {
      const body = { class_id: Number(classId), academic_year_id: Number(yearId) };
      if (needsBirthDate && birthDate) body.birth_date = birthDate;
      const res = await apiPost(`/api/enrollment/requests/${request.id}/approve/`, body);
      onApproved(request.id, res.student_name || request.full_name);
    } catch (err) {
      setError(err?.message || t('secretary.enrollmentRequestsPage.errorApprove'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ background: 'var(--color-surface, #fff)', borderRadius: 12, padding: '1.5rem', width: '100%', maxWidth: 480, boxShadow: '0 20px 60px rgba(0,0,0,0.15)', maxHeight: '90vh', overflowY: 'auto' }}>
        <h3 style={{ margin: '0 0 1.25rem' }}>{t('secretary.enrollmentRequestsPage.approveTitle')}</h3>
        <p style={{ fontSize: '0.88rem', fontWeight: 500, marginBottom: '1rem' }}>{request.full_name}</p>

        <label className="field" style={{ marginBottom: '0.75rem' }}>
          <span>{t('secretary.enrollmentRequestsPage.approveClass')}</span>
          <select className="search-input" value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">{t('secretary.enrollmentRequestsPage.selectClass')}</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>

        <label className="field" style={{ marginBottom: '0.75rem' }}>
          <span>{t('secretary.enrollmentRequestsPage.approveYear')}</span>
          <select className="search-input" value={yearId} onChange={(e) => setYearId(e.target.value)}>
            <option value="">{t('secretary.enrollmentRequestsPage.selectYear')}</option>
            {years.map((y) => <option key={y.id} value={y.id}>{y.name || y.label || y.year}</option>)}
          </select>
        </label>

        {needsBirthDate && (
          <label className="field" style={{ marginBottom: '0.75rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              {t('secretary.enrollmentRequestsPage.approveBirthDate')}
              <span style={{ fontSize: '0.75rem', background: '#fee2e2', color: '#dc2626', padding: '0.1rem 0.4rem', borderRadius: 4, fontWeight: 600 }}>
                {t('common.required') || 'Requis'}
              </span>
            </span>
            <input
              type="date"
              className="search-input"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              required
            />
            <span style={{ fontSize: '0.75rem', color: 'var(--color-muted)' }}>
              {t('secretary.enrollmentRequestsPage.approveBirthDateHint')}
            </span>
          </label>
        )}

        <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8, padding: '0.75rem', fontSize: '0.82rem', color: '#0369a1', marginBottom: '1rem' }}>
          ℹ️ {t('secretary.enrollmentRequestsPage.approveParentInfo')}
        </div>

        {error && <p style={{ color: 'var(--color-danger, #dc2626)', fontSize: '0.85rem', marginBottom: '0.75rem' }}>{error}</p>}

        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={submitting}>{t('common.cancel')}</button>
          <button type="button" className="btn btn--primary" onClick={submit} disabled={submitting}>
            {submitting ? t('secretary.enrollmentRequestsPage.approving') : t('secretary.enrollmentRequestsPage.approveSubmit')}
          </button>
        </div>
      </div>
    </div>
  );
}

function DetailModal({ request, onClose, onApprove, onReject, rejecting, t }) {
  const p = t('secretary.enrollmentRequestsPage');
  const genderLabel = request.gender === 'male' ? p.male : request.gender === 'female' ? p.female : request.gender || '—';

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ background: 'var(--color-surface, #fff)', borderRadius: 12, padding: '1.5rem', width: '100%', maxWidth: 560, boxShadow: '0 20px 60px rgba(0,0,0,0.15)', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
          <h3 style={{ margin: 0 }}>{p.detailTitle}</h3>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>×</button>
        </div>

        {/* Photo */}
        {request.photo && (
          <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
            <img src={request.photo} alt={request.full_name} style={{ width: 90, height: 90, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--color-border, #e5e7eb)' }} />
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem 1rem', marginBottom: '1rem' }}>
          {[
            [p.detailName, request.full_name],
            [p.detailGender, genderLabel],
            [p.detailBirthDate, request.birth_date || '—'],
            [p.detailNni, request.nni || '—'],
            [p.detailParentName, request.parent_name || '—'],
            [p.detailParentPhone, request.parent_phone || '—'],
            [p.detailSubmittedAt, request.submitted_at ? new Date(request.submitted_at).toLocaleDateString(dateLocale()) : '—'],
          ].map(([label, value]) => (
            <div key={label}>
              <div style={{ fontSize: '0.75rem', color: 'var(--color-muted)', fontWeight: 600 }}>{label}</div>
              <div style={{ fontSize: '0.9rem' }}>{value}</div>
            </div>
          ))}
        </div>

        {/* Documents */}
        {request.documents?.length > 0 && (
          <div style={{ marginBottom: '1rem' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-muted)', fontWeight: 600, marginBottom: '0.4rem' }}>{p.detailDocuments}</div>
            {request.documents.map((doc) => (
              <a key={doc.id} href={doc.file} target="_blank" rel="noopener noreferrer"
                style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-primary, #4f46e5)', marginBottom: '0.25rem' }}>
                📄 {doc.label || doc.file.split('/').pop()}
              </a>
            ))}
          </div>
        )}

        {request.status === 'pending' && (
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', borderTop: '1px solid var(--color-border, #e5e7eb)', paddingTop: '1rem' }}>
            <button type="button" className="btn btn--ghost" onClick={onReject} disabled={rejecting} style={{ color: '#dc2626' }}>
              {rejecting ? p.rejecting : p.rejectBtn}
            </button>
            <button type="button" className="btn btn--primary" onClick={onApprove}>
              {p.approveBtn}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SecretaryEnrollmentRequestsPage() {
  const { t } = useLanguage();
  const { addToast } = useToast();

  const [tab, setTab] = useState('pending');
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [approveRequest, setApproveRequest] = useState(null);
  const [rejecting, setRejecting] = useState(false);

  const p = (key) => t(`secretary.enrollmentRequestsPage.${key}`);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const url = tab ? `/api/enrollment/requests/?status=${tab}` : '/api/enrollment/requests/';
      const data = await apiGet(url);
      setRequests(Array.isArray(data) ? data : (data?.results ?? []));
    } catch {
      addToast(p('errorLoad'), 'error');
    } finally {
      setLoading(false);
    }
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  const handleReject = async () => {
    if (!selected) return;
    setRejecting(true);
    try {
      await apiPost(`/api/enrollment/requests/${selected.id}/reject/`, {});
      setRequests((prev) => prev.filter((r) => r.id !== selected.id));
      addToast(p('rejected'));
      setSelected(null);
    } catch (err) {
      addToast(err?.message || p('errorReject'), 'error');
    } finally {
      setRejecting(false);
    }
  };

  const handleApproved = (id, studentName) => {
    setRequests((prev) => prev.filter((r) => r.id !== id));
    addToast(`${p('approved')} ${studentName}`);
    setApproveRequest(null);
    setSelected(null);
  };

  const tabKeys = [
    { value: 'pending',  label: p('tabPending') },
    { value: 'approved', label: p('tabApproved') },
    { value: 'rejected', label: p('tabRejected') },
    { value: '',         label: p('tabAll') },
  ];

  const statusLabel = (s) => p(`status${s.charAt(0).toUpperCase() + s.slice(1)}`) || s;

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{p('title')}</h1>
          <p className="page-header__sub">{p('subtitle')}</p>
        </div>
      </header>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        {tabKeys.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            className={`btn ${tab === value ? 'btn--primary' : 'btn--ghost'} btn--sm`}
            onClick={() => { setTab(value); setSelected(null); }}
          >
            {label}
          </button>
        ))}
      </div>

      <GlassCard>
        {loading ? (
          <p style={{ color: 'var(--color-muted)' }}>{t('common.loading')}</p>
        ) : requests.length === 0 ? (
          <p style={{ color: 'var(--color-muted)' }}>{p('noRequests')}</p>
        ) : (
          <table className="data-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>{p('colName')}</th>
                <th>{p('colParent')}</th>
                <th>{p('colDate')}</th>
                <th>{p('colStatus')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((req) => (
                <tr key={req.id}>
                  <td style={{ fontWeight: 500 }}>{req.full_name || '—'}</td>
                  <td style={{ fontSize: '0.85rem' }}>
                    <div>{req.parent_name || '—'}</div>
                    <div style={{ color: 'var(--color-muted)', fontSize: '0.78rem' }}>{req.parent_phone || ''}</div>
                  </td>
                  <td style={{ fontSize: '0.82rem', color: 'var(--color-muted)' }}>
                    {req.submitted_at ? new Date(req.submitted_at).toLocaleDateString(dateLocale()) : '—'}
                  </td>
                  <td><StatusBadge status={req.status} label={req.status_display || statusLabel(req.status)} /></td>
                  <td>
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => setSelected(req)}>
                      {p('viewDetails')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </GlassCard>

      {selected && !approveRequest && (
        <DetailModal
          request={selected}
          onClose={() => setSelected(null)}
          onApprove={() => setApproveRequest(selected)}
          onReject={handleReject}
          rejecting={rejecting}
          t={t}
        />
      )}

      {approveRequest && (
        <ApproveModal
          request={approveRequest}
          onClose={() => setApproveRequest(null)}
          onApproved={handleApproved}
          t={t}
        />
      )}
    </div>
  );
}
