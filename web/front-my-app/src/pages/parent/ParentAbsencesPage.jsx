import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParent } from '../../context/ParentContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiGet } from '../../utils/api';
import GlassCard from '../../components/GlassCard';
import ChildSelector from '../../components/parent/ChildSelector';
import { normalizeAbsence, paginated } from '../../utils/normalize';

function buildQuery(childId, { dateFrom, dateTo, isJustified }) {
  const params = new URLSearchParams();
  if (childId) params.set('student_id', String(childId));
  if (dateFrom) params.set('date_from', dateFrom);
  if (dateTo) params.set('date_to', dateTo);
  if (isJustified !== '') params.set('is_justified', isJustified);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

const today = new Date().toISOString().slice(0, 10);
const firstOfMonth = today.slice(0, 7) + '-01';

export default function ParentAbsencesPage() {
  const { selectedChild } = useParent();
  const { t } = useLanguage();

  const [dateFrom, setDateFrom] = useState(firstOfMonth);
  const [dateTo, setDateTo] = useState(today);
  const [isJustified, setIsJustified] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');

  const [absences, setAbsences] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!selectedChild) return;
    setLoading(true);
    setError('');
    try {
      const qs = buildQuery(selectedChild.id, { dateFrom, dateTo, isJustified });
      const data = await apiGet(`/api/operations/absences/${qs}`);
      setAbsences(paginated(data).map(normalizeAbsence));
    } catch {
      setError(t('parent.absencesPage.error'));
      setAbsences([]);
    } finally {
      setLoading(false);
    }
  }, [selectedChild, dateFrom, dateTo, isJustified, t]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setSubjectFilter(''); }, [absences]);

  const subjects = useMemo(() => {
    const set = new Set();
    absences.forEach((a) => { if (a.subject_name) set.add(a.subject_name); });
    return [...set].sort();
  }, [absences]);

  const filtered = useMemo(() => {
    if (!subjectFilter) return absences;
    return absences.filter((a) => a.subject_name === subjectFilter);
  }, [absences, subjectFilter]);

  const justifiedCount   = useMemo(() => filtered.filter((a) =>  a.is_justified).length, [filtered]);
  const unjustifiedCount = useMemo(() => filtered.filter((a) => !a.is_justified).length, [filtered]);

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('parent.absencesPage.title')}</h1>
        <p className="page-header__sub">
          {t('parent.absencesPage.subtitle')}
          {selectedChild ? ` — ${selectedChild.first_name} ${selectedChild.last_name}` : ''}
        </p>
      </header>

      <ChildSelector className="child-selector--spaced" />

      {selectedChild && (
        <>
          {/* ── Filters ── */}
          <GlassCard style={{ marginBottom: '1.25rem' }}>
            <h3 className="card-title" style={{ marginBottom: '1rem' }}>
              {t('parent.absencesPage.filtersTitle')}
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end' }}>
              <label style={labelStyle}>
                {t('parent.absencesPage.from')}
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="search-input"
                  style={{ padding: '0.4rem 0.65rem' }}
                />
              </label>
              <label style={labelStyle}>
                {t('parent.absencesPage.to')}
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="search-input"
                  style={{ padding: '0.4rem 0.65rem' }}
                />
              </label>
              <label style={labelStyle}>
                {t('parent.absencesPage.status')}
                <select
                  value={isJustified}
                  onChange={(e) => setIsJustified(e.target.value)}
                  className="search-input"
                  style={{ padding: '0.4rem 0.65rem', minWidth: 150 }}
                >
                  <option value="">{t('parent.absencesPage.allStatuses')}</option>
                  <option value="true">{t('parent.absencesPage.justified')}</option>
                  <option value="false">{t('parent.absencesPage.notJustified')}</option>
                </select>
              </label>
              {subjects.length > 0 && (
                <label style={labelStyle}>
                  {t('parent.absencesPage.subject')}
                  <select
                    value={subjectFilter}
                    onChange={(e) => setSubjectFilter(e.target.value)}
                    className="search-input"
                    style={{ padding: '0.4rem 0.65rem', minWidth: 160 }}
                  >
                    <option value="">{t('parent.absencesPage.allSubjects')}</option>
                    {subjects.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          </GlassCard>

          {/* ── Summary cards ── */}
          {!loading && filtered.length > 0 && (
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
              <StatCard value={filtered.length}   label={t('parent.absencesPage.totalLabel')} />
              <StatCard value={justifiedCount}     label={t('parent.absencesPage.justifiedLabel')}    color="#12b76a" />
              <StatCard value={unjustifiedCount}   label={t('parent.absencesPage.notJustifiedLabel')} color="#f04438" />
            </div>
          )}

          {/* ── Table ── */}
          <GlassCard>
            <h3 className="card-title" style={{ marginBottom: '1rem' }}>
              {t('parent.absencesPage.listTitle')} — {selectedChild.first_name} {selectedChild.last_name}
            </h3>

            {loading ? (
              <p className="empty-msg">{t('parent.absencesPage.loading')}</p>
            ) : error ? (
              <p className="empty-msg" style={{ color: '#f04438' }}>{error}</p>
            ) : filtered.length === 0 ? (
              <p className="empty-msg">{t('parent.absencesPage.noAbsences')}</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border-color, rgba(0,0,0,0.1))' }}>
                      <Th align="left">{t('parent.absencesPage.colDate')}</Th>
                      <Th align="left">{t('parent.absencesPage.colSubject')}</Th>
                      <Th align="center">{t('parent.absencesPage.colStatus')}</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((a) => (
                      <tr key={a.id} style={{ borderBottom: '1px solid var(--border-color, rgba(0,0,0,0.06))' }}>
                        <td style={{ padding: '0.6rem 0.75rem', fontFamily: 'monospace', fontSize: '0.85rem' }}>
                          {a.date || '—'}
                        </td>
                        <td style={{ padding: '0.6rem 0.75rem', color: a.subject_name ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                          {a.subject_name || <span className="text-muted">{t('parent.absencesPage.fullDay')}</span>}
                        </td>
                        <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center' }}>
                          {a.is_justified
                            ? <span className="status-pill status-pill--paid">{t('parent.absencesPage.justifiedPill')}</span>
                            : <span className="status-pill status-pill--overdue">{t('parent.absencesPage.notJustifiedPill')}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </GlassCard>
        </>
      )}
    </div>
  );
}

const labelStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '0.3rem',
  fontSize: '0.83rem',
  fontWeight: 600,
  color: 'var(--text-secondary)',
};

function StatCard({ value, label, color }) {
  return (
    <div className="glass-card" style={{ flex: 1, minWidth: 110, padding: '0.75rem 1rem', textAlign: 'center' }}>
      <div style={{ fontSize: '1.5rem', fontWeight: 700, color: color || 'var(--text-primary)' }}>
        {value}
      </div>
      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>{label}</div>
    </div>
  );
}

function Th({ children, align }) {
  return (
    <th style={{ textAlign: align || 'left', padding: '0.5rem 0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
      {children}
    </th>
  );
}
