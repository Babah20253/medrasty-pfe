import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParent } from '../../context/ParentContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiGet, downloadPdf } from '../../utils/api';
import GlassCard from '../../components/GlassCard';
import ChildSelector from '../../components/parent/ChildSelector';

/* ── CSS responsive injecté une seule fois ── */
const BULLETIN_CSS = `
  .bulletin-card { padding: 0.875rem !important; }

  .bulletin-header {
    display: flex;
    gap: 0.75rem 1.25rem;
    flex-wrap: wrap;
    margin-bottom: 0.75rem;
  }
  .bulletin-header__school {
    flex: 1;
    min-width: 180px;
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
  }
  .bulletin-header__school strong { font-size: 0.9rem; line-height: 1.3; }
  .bulletin-header__meta {
    flex: 1.4;
    min-width: 200px;
    display: flex;
    flex-direction: column;
    gap: 0;
  }
  .bulletin-header__row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 0.5rem;
    font-size: 0.78rem;
    padding: 0.18rem 0;
    border-bottom: 1px solid rgba(0,0,0,0.05);
  }
  .bulletin-header__row span  { color: var(--text-muted); white-space: nowrap; }
  .bulletin-header__row strong { font-size: 0.8rem; text-align: right; }

  .bulletin-table-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; border-radius: 6px; }
  .bulletin-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.78rem;
    min-width: 360px;
  }
  .bulletin-table thead tr { background: rgba(70,95,255,0.06); }
  .bulletin-table th {
    padding: 0.3rem 0.5rem;
    text-align: center;
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    color: var(--text-muted);
    white-space: nowrap;
    border-bottom: 2px solid rgba(70,95,255,0.12);
  }
  .bulletin-table__th-subject { text-align: left !important; }
  .bulletin-table td {
    padding: 0.28rem 0.5rem;
    border-bottom: 1px solid rgba(0,0,0,0.05);
  }
  .bulletin-table__subject {
    text-align: left;
    font-size: 0.79rem;
    min-width: 110px;
    max-width: 170px;
  }
  .bulletin-table__score { text-align: center; color: var(--text-muted); font-variant-numeric: tabular-nums; }
  .bulletin-table__avg   { text-align: center; font-weight: 700; font-size: 0.82rem; font-variant-numeric: tabular-nums; }

  .bulletin-footer {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem 1.25rem;
    padding-top: 0.65rem;
    border-top: 1px solid rgba(0,0,0,0.08);
    font-size: 0.8rem;
  }
  .bulletin-footer__row {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    white-space: nowrap;
  }
  .bulletin-footer__row span  { color: var(--text-muted); }
  .bulletin-footer__row strong { font-weight: 700; }

  .bulletin-module-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.25rem 0.75rem;
    padding: 0.45rem 0.75rem;
    margin-bottom: 0.2rem;
    background: rgba(70,95,255,0.07);
    border-radius: 6px;
    border-inline-start: 3px solid var(--color-primary, #465fff);
  }
  .bulletin-module-header strong { font-size: 0.83rem; }
  .bulletin-module-meta { display: flex; gap: 0.5rem; align-items: center; font-size: 0.76rem; flex-wrap: wrap; }

  @media (max-width: 540px) {
    .bulletin-card { padding: 0.6rem !important; }
    .bulletin-header__school strong { font-size: 0.8rem; }
    .bulletin-header__row { font-size: 0.72rem; }
    .bulletin-header__row strong { font-size: 0.74rem; }
    .bulletin-table { font-size: 0.7rem; min-width: 300px; }
    .bulletin-table th { font-size: 0.63rem; padding: 0.22rem 0.35rem; }
    .bulletin-table td { padding: 0.22rem 0.35rem; }
    .bulletin-table__subject { min-width: 85px; max-width: 120px; font-size: 0.7rem; }
    .bulletin-table__avg { font-size: 0.74rem; }
    .bulletin-footer { font-size: 0.72rem; gap: 0.25rem 0.75rem; }
    .bulletin-module-header { padding: 0.35rem 0.6rem; }
    .bulletin-module-header strong { font-size: 0.76rem; }
    .bulletin-module-meta { font-size: 0.7rem; }
  }
`;

let _bulletinStyleInjected = false;
function injectBulletinStyle() {
  if (_bulletinStyleInjected) return;
  const el = document.createElement('style');
  el.textContent = BULLETIN_CSS;
  document.head.appendChild(el);
  _bulletinStyleInjected = true;
}

const fmt = (v) => (v != null && v !== '' ? parseFloat(v).toFixed(2) : '—');

function statusPill(status, t) {
  const STATUS_MAP = {
    valid:      { label: t('parent.academicPage.statusValid'),      cls: 'status-pill--paid' },
    rattrapage: { label: t('parent.academicPage.statusRattrapage'), cls: 'status-pill--late' },
    ajournee:   { label: t('parent.academicPage.statusAjournee'),   cls: 'status-pill--overdue' },
  };
  const s = STATUS_MAP[status] || { label: status || '—', cls: 'status-pill--pending' };
  return <span className={`status-pill ${s.cls}`} style={{ fontSize: '0.7rem', padding: '0.15rem 0.45rem' }}>{s.label}</span>;
}

/* ── Bulletin École ── */
function BulletinEcole({ school, child, periodAverages, academicYearName, t }) {
  const [periodIdx, setPeriodIdx] = useState(0);
  const [bulletin, setBulletin]   = useState(null);
  const [loading, setLoading]     = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError]         = useState(null);

  const activePeriod = periodAverages[periodIdx] || null;

  const load = useCallback(async () => {
    if (!activePeriod) return;
    setLoading(true); setError(null);
    try {
      const data = await apiGet(
        `/api/operations/grades/student/${child.id}/report-card/?academic_year_id=${activePeriod.academic_year_id}&period_id=${activePeriod.period_id}`
      );
      setBulletin(data);
    } catch (e) {
      setError(e?.message || t('parent.academicPage.bulletinUnavailable'));
      setBulletin(null);
    } finally { setLoading(false); }
  }, [child.id, activePeriod, t]);

  useEffect(() => { load(); }, [load]);

  const testCols = useMemo(() => {
    if (!bulletin?.lines?.length) return 0;
    let max = 0;
    bulletin.lines.forEach((l) => {
      if (l.test_3 != null) max = 3;
      else if (l.test_2 != null && max < 2) max = 2;
      else if (l.test_1 != null && max < 1) max = 1;
    });
    return max;
  }, [bulletin]);

  const handleDownloadPdf = async () => {
    if (!activePeriod) return;
    setDownloading(true);
    try {
      await downloadPdf(
        `/api/operations/grades/student/${child.id}/report-card/pdf/?academic_year_id=${activePeriod.academic_year_id}&period_id=${activePeriod.period_id}`,
        `bulletin_${child.id}_${activePeriod.period_name || activePeriod.period_id}.pdf`
      );
    } catch (e) {
      setError(e.message || t('parent.academicPage.bulletinUnavailable'));
    } finally { setDownloading(false); }
  };

  return (
    <>
      {periodAverages.length > 0 && (
        <div className="tabs" style={{ marginBottom: '0.75rem', flexWrap: 'wrap' }}>
          {periodAverages.map((p, i) => (
            <button key={p.period_id} type="button"
              className={`tabs__btn${periodIdx === i ? ' tabs__btn--active' : ''}`}
              style={{ fontSize: '0.8rem', padding: '0.3rem 0.85rem' }}
              onClick={() => { setPeriodIdx(i); setBulletin(null); }}
            >
              {p.period_name || `${t('parent.academicPage.trimestre')} ${i + 1}`}
            </button>
          ))}
        </div>
      )}

      <GlassCard className="bulletin-card">
        {/* Header */}
        <div className="bulletin-header">
          <div className="bulletin-header__school">
            <strong>{school.name}</strong>
            <span className="text-muted" style={{ fontSize: '0.73rem' }}>
              {t('parent.academicPage.yearLabel')} : {bulletin?.academic_year ? String(bulletin.academic_year) : academicYearName || '—'}
            </span>
          </div>
          <div className="bulletin-header__meta">
            <div className="bulletin-header__row">
              <span>{t('parent.academicPage.studentLabel')}</span>
              <strong>{child.first_name} {child.last_name}</strong>
            </div>
            <div className="bulletin-header__row">
              <span>{t('parent.academicPage.classLabel')}</span>
              <strong>{bulletin?.class_name || child.class_name || '—'}</strong>
            </div>
            {(bulletin?.cycle || child.school_cycle) && (
              <div className="bulletin-header__row">
                <span>{t('parent.academicPage.cycleLabel')}</span>
                <strong>{bulletin?.cycle || child.school_cycle}</strong>
              </div>
            )}
            {(bulletin?.level || child.level_name) && (
              <div className="bulletin-header__row">
                <span>{t('parent.academicPage.levelLabel')}</span>
                <strong>{bulletin?.level || child.level_name}</strong>
              </div>
            )}
            {child.call_number && (
              <div className="bulletin-header__row">
                <span>{t('parent.academicPage.callNumberLabel')}</span>
                <strong>{child.call_number}</strong>
              </div>
            )}
            <div className="bulletin-header__row">
              <span>{t('parent.academicPage.periodLabel')}</span>
              <strong>{activePeriod?.period_name || '—'}</strong>
            </div>
          </div>
        </div>

        {loading && <p style={{ padding: '1.5rem', opacity: 0.55, textAlign: 'center', fontSize: '0.82rem' }}>{t('parent.academicPage.loadingBulletin')}</p>}
        {error && <p style={{ padding: '0.75rem', color: '#e53e3e', textAlign: 'center', fontSize: '0.8rem' }}>{error}</p>}

        {!loading && !error && bulletin?.lines?.length > 0 && (
          <div className="bulletin-table-wrap">
            <table className="bulletin-table">
              <thead>
                <tr>
                  <th className="bulletin-table__th-subject">{t('parent.academicPage.colSubject')}</th>
                  <th>{t('parent.academicPage.colCoef')}</th>
                  {testCols >= 1 && <th>{t('parent.academicPage.colTest1')}</th>}
                  {testCols >= 2 && <th>{t('parent.academicPage.colTest2')}</th>}
                  {testCols >= 3 && <th>{t('parent.academicPage.colTest3')}</th>}
                  <th>{t('parent.academicPage.colExam')}</th>
                  <th>{t('parent.academicPage.colTestAvg')}</th>
                  <th>{t('parent.academicPage.colSubjectAvg')}</th>
                </tr>
              </thead>
              <tbody>
                {bulletin.lines.map((line) => (
                  <tr key={line.id}>
                    <td className="bulletin-table__subject">{line.subject_name || '—'}</td>
                    <td className="bulletin-table__score" style={{ opacity: 0.65 }}>
                      {line.coefficient ? parseFloat(line.coefficient) : '—'}
                    </td>
                    {testCols >= 1 && (
                      <td className="bulletin-table__score">
                        {line.test_1 != null ? fmt(line.test_1) : <span className="text-muted">—</span>}
                      </td>
                    )}
                    {testCols >= 2 && (
                      <td className="bulletin-table__score">
                        {line.test_2 != null ? fmt(line.test_2) : <span className="text-muted">—</span>}
                      </td>
                    )}
                    {testCols >= 3 && (
                      <td className="bulletin-table__score">
                        {line.test_3 != null ? fmt(line.test_3) : <span className="text-muted">—</span>}
                      </td>
                    )}
                    <td className="bulletin-table__score">
                      {line.exam != null ? fmt(line.exam) : <span className="text-muted">—</span>}
                    </td>
                    <td className="bulletin-table__score">
                      {line.test_average != null ? fmt(line.test_average) : <span className="text-muted">—</span>}
                    </td>
                    <td className="bulletin-table__avg"
                      style={{ color: line.subject_average != null && parseFloat(line.subject_average) < 10 ? '#e53e3e' : undefined }}>
                      {line.subject_average != null ? fmt(line.subject_average) : <span className="text-muted">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && bulletin && (
          <div className="bulletin-footer" style={{ marginTop: '0.65rem' }}>
            <div className="bulletin-footer__row">
              <span>{t('parent.academicPage.generalAvg')}</span>
              <strong>{bulletin.general_average != null ? `${fmt(bulletin.general_average)} / 20` : '—'}</strong>
            </div>
            <div className="bulletin-footer__row">
              <span>{t('parent.academicPage.rank')}</span>
              <strong>{bulletin.rank != null && bulletin.class_size != null ? `${bulletin.rank} / ${bulletin.class_size}` : '—'}</strong>
            </div>
            <div className="bulletin-footer__row">
              <span>{t('parent.academicPage.absences')}</span>
              <strong>{bulletin.absences_count ?? '—'}</strong>
            </div>
            <div className="bulletin-footer__row">
              <span>{t('parent.academicPage.status')}</span>
              {statusPill(bulletin.status, t)}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem' }}>
          <button type="button" className="btn btn--primary btn--sm"
            disabled={!activePeriod || loading || downloading}
            onClick={handleDownloadPdf}
            style={{ fontSize: '0.78rem', padding: '0.35rem 0.85rem' }}>
            {downloading ? '…' : t('parent.academicPage.downloadPdf')}
          </button>
        </div>
      </GlassCard>
    </>
  );
}

/* ── Bulletin Université (modules) ── */
function BulletinUniversite({ school, child, periodAverages, academicYearName, t }) {
  const [periodIdx, setPeriodIdx] = useState(0);
  const [releve, setReleve]       = useState(null);
  const [loading, setLoading]     = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError]         = useState(null);

  const activePeriod = periodAverages[periodIdx] || null;

  const load = useCallback(async () => {
    if (!activePeriod) return;
    setLoading(true); setError(null);
    try {
      const data = await apiGet(
        `/api/operations/grades/student/${child.id}/university-report-card/?academic_year_id=${activePeriod.academic_year_id}&period_id=${activePeriod.period_id}`
      );
      setReleve(data);
    } catch (e) {
      setError(e?.message || t('parent.academicPage.releveUnavailable'));
      setReleve(null);
    } finally { setLoading(false); }
  }, [child.id, activePeriod, t]);

  useEffect(() => { load(); }, [load]);

  const handleDownloadPdf = async () => {
    if (!activePeriod) return;
    setDownloading(true);
    try {
      await downloadPdf(
        `/api/operations/grades/student/${child.id}/university-report-card/pdf/?academic_year_id=${activePeriod.academic_year_id}&period_id=${activePeriod.period_id}`,
        `releve_${child.id}_${activePeriod.period_name || activePeriod.period_id}.pdf`
      );
    } catch (e) {
      setError(e.message || t('parent.academicPage.releveUnavailable'));
    } finally { setDownloading(false); }
  };

  return (
    <>
      {periodAverages.length > 0 && (
        <div className="tabs" style={{ marginBottom: '0.75rem', flexWrap: 'wrap' }}>
          {periodAverages.map((p, i) => (
            <button key={p.period_id} type="button"
              className={`tabs__btn${periodIdx === i ? ' tabs__btn--active' : ''}`}
              style={{ fontSize: '0.8rem', padding: '0.3rem 0.85rem' }}
              onClick={() => { setPeriodIdx(i); setReleve(null); }}
            >
              {p.period_name || `${t('parent.academicPage.semestre')} ${i + 1}`}
            </button>
          ))}
        </div>
      )}

      <GlassCard className="bulletin-card">
        {/* Header */}
        <div className="bulletin-header">
          <div className="bulletin-header__school">
            <strong>{school.name}</strong>
            <span className="text-muted" style={{ fontSize: '0.73rem' }}>
              {t('parent.academicPage.yearLabel')} : {academicYearName || '—'}
            </span>
          </div>
          <div className="bulletin-header__meta">
            <div className="bulletin-header__row">
              <span>{t('parent.academicPage.studentUnivLabel')}</span>
              <strong>{child.first_name} {child.last_name}</strong>
            </div>
            <div className="bulletin-header__row">
              <span>{t('parent.academicPage.matriculeLabel')}</span>
              <strong>{child.matricule || '—'}</strong>
            </div>
            {(releve?.department_name || releve?.specialty_name) && (
              <div className="bulletin-header__row">
                <span>{t('parent.academicPage.departmentLabel')}</span>
                <strong>{releve.department_name || '—'}</strong>
              </div>
            )}
            {releve?.specialty_name && (
              <div className="bulletin-header__row">
                <span>{t('parent.academicPage.specialtyLabel')}</span>
                <strong>{releve.specialty_name}</strong>
              </div>
            )}
            {(releve?.level_name || child.level_name) && (
              <div className="bulletin-header__row">
                <span>{t('parent.academicPage.levelLabel')}</span>
                <strong>{releve?.level_name || child.level_name}</strong>
              </div>
            )}
            <div className="bulletin-header__row">
              <span>{t('parent.academicPage.periodLabel')}</span>
              <strong>{activePeriod?.period_name || '—'}</strong>
            </div>
          </div>
        </div>

        {loading && <p style={{ padding: '1.5rem', opacity: 0.55, textAlign: 'center', fontSize: '0.82rem' }}>{t('parent.academicPage.loadingReleve')}</p>}
        {error && <p style={{ padding: '0.75rem', color: '#e53e3e', textAlign: 'center', fontSize: '0.8rem' }}>{error}</p>}

        {!loading && !error && releve?.modules?.map((mod) => (
          <div key={mod.id} style={{ marginBottom: '0.85rem' }}>
            <div className="bulletin-module-header">
              <strong>{mod.module_name}</strong>
              <div className="bulletin-module-meta">
                {mod.module_average != null && (
                  <span>{t('parent.academicPage.colModuleAvg')} : <strong>{fmt(mod.module_average)}/20</strong></span>
                )}
                {statusPill(mod.status, t)}
              </div>
            </div>

            <div className="bulletin-table-wrap">
              <table className="bulletin-table">
                <thead>
                  <tr>
                    <th className="bulletin-table__th-subject">{t('parent.academicPage.colSubject')}</th>
                    <th>{t('parent.academicPage.colCoef')}</th>
                    <th>{t('parent.academicPage.colDevoir')}</th>
                    <th>{t('parent.academicPage.colComps')}</th>
                    <th>{t('parent.academicPage.colSubjectAvg')}</th>
                    <th>{t('parent.academicPage.colStatus')}</th>
                  </tr>
                </thead>
                <tbody>
                  {mod.lines?.map((line) => (
                    <tr key={line.id}>
                      <td className="bulletin-table__subject">{line.subject_name || '—'}</td>
                      <td className="bulletin-table__score" style={{ opacity: 0.65 }}>
                        {line.coefficient ? parseFloat(line.coefficient) : '—'}
                      </td>
                      <td className="bulletin-table__score">
                        {line.devoir != null ? fmt(line.devoir) : <span className="text-muted">—</span>}
                      </td>
                      <td className="bulletin-table__score">
                        {line.compos != null ? fmt(line.compos) : <span className="text-muted">—</span>}
                      </td>
                      <td className="bulletin-table__avg"
                        style={{ color: line.subject_average != null && parseFloat(line.subject_average) < 10 ? '#e53e3e' : undefined }}>
                        {line.subject_average != null ? fmt(line.subject_average) : <span className="text-muted">—</span>}
                      </td>
                      <td style={{ textAlign: 'center' }}>{statusPill(line.status, t)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}

        {!loading && releve && (
          <div className="bulletin-footer" style={{ marginTop: '0.65rem' }}>
            <div className="bulletin-footer__row">
              <span>{t('parent.academicPage.generalAvg')} {activePeriod?.period_name}</span>
              <strong>{releve.general_average != null ? `${fmt(releve.general_average)} / 20` : '—'}</strong>
            </div>
            {releve.rank != null && releve.class_size != null && (
              <div className="bulletin-footer__row">
                <span>{t('parent.academicPage.rank')}</span>
                <strong>{releve.rank} / {releve.class_size}</strong>
              </div>
            )}
            <div className="bulletin-footer__row">
              <span>{t('parent.academicPage.status')}</span>
              {statusPill(releve.status, t)}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem' }}>
          <button type="button" className="btn btn--primary btn--sm"
            disabled={!activePeriod || loading || downloading}
            onClick={handleDownloadPdf}
            style={{ fontSize: '0.78rem', padding: '0.35rem 0.85rem' }}>
            {downloading ? '…' : t('parent.academicPage.downloadReleve')}
          </button>
        </div>
      </GlassCard>
    </>
  );
}

/* ── Page principale ── */
export default function ParentAcademicPage() {
  const { school, selectedChild, selectedChildDashboard, dashboardData } = useParent();
  const { t } = useLanguage();
  const isUniversity = school?.type === 'university';

  /* Inject responsive CSS once */
  useMemo(() => { injectBulletinStyle(); }, []);

  const periodAverages = useMemo(
    () => selectedChildDashboard?.period_averages || [],
    [selectedChildDashboard]
  );

  const academicYearName = useMemo(
    () => dashboardData?.children?.find((c) => c.id === selectedChild?.id)?.academic_year_name || '',
    [dashboardData, selectedChild]
  );

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1 style={{ fontSize: 'clamp(1.1rem, 4vw, 1.6rem)' }}>
            {isUniversity ? t('parent.academicPage.titleUniv') : t('parent.academicPage.titleSchool')}
          </h1>
          <p className="page-header__sub" style={{ fontSize: '0.8rem' }}>
            {isUniversity ? t('parent.academicPage.subtitleUniv') : t('parent.academicPage.subtitleSchool')}
          </p>
        </div>
      </header>

      <ChildSelector className="child-selector--spaced" />

      {!selectedChild ? (
        <p className="empty-msg">{t('parent.academicPage.selectChild')}</p>
      ) : periodAverages.length === 0 ? (
        <GlassCard>
          <p className="empty-msg" style={{ padding: '1.5rem 0', fontSize: '0.85rem' }}>
            {t('parent.academicPage.noPeriod')}
          </p>
        </GlassCard>
      ) : isUniversity ? (
        <BulletinUniversite
          school={school}
          child={selectedChild}
          periodAverages={periodAverages}
          academicYearName={academicYearName}
          t={t}
        />
      ) : (
        <BulletinEcole
          school={school}
          child={selectedChild}
          periodAverages={periodAverages}
          academicYearName={academicYearName}
          t={t}
        />
      )}
    </div>
  );
}
