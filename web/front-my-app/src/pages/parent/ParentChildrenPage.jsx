import React, { useCallback, useEffect, useState } from 'react';
import { useParent } from '../../context/ParentContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiGet } from '../../utils/api';
import GlassCard from '../../components/GlassCard';
import ChildSelector from '../../components/parent/ChildSelector';
import { normalizeAbsence, normalizeIncident, paginated } from '../../utils/normalize';

export default function ParentChildrenPage() {
  const { myChildren, selectedChild } = useParent();
  const { t } = useLanguage();

  const SEVERITY_MAP = {
    low:    { label: t('parent.childrenPage.severityLow'),    cls: 'status-pill--pending' },
    medium: { label: t('parent.childrenPage.severityMedium'), cls: 'status-pill--late' },
    high:   { label: t('parent.childrenPage.severityHigh'),   cls: 'status-pill--overdue' },
  };

  const todayStr = new Date().toISOString().slice(0, 10);
  const [dateFilter, setDateFilter] = useState(todayStr);

  const [absences, setAbsences] = useState([]);
  const [absencesLoading, setAbsencesLoading] = useState(false);

  const [incidents, setIncidents] = useState([]);
  const [incidentsLoading, setIncidentsLoading] = useState(false);

  const loadAbsences = useCallback(async () => {
    if (!selectedChild) return;
    setAbsencesLoading(true);
    try {
      const data = await apiGet(
        `/api/operations/absences/?student_id=${selectedChild.id}&date=${dateFilter}`
      );
      setAbsences(paginated(data).map(normalizeAbsence));
    } catch {
      setAbsences([]);
    } finally {
      setAbsencesLoading(false);
    }
  }, [selectedChild, dateFilter]);

  const loadIncidents = useCallback(async () => {
    if (!selectedChild) return;
    setIncidentsLoading(true);
    try {
      const data = await apiGet(`/api/operations/incidents/?student_id=${selectedChild.id}`);
      setIncidents(paginated(data).map(normalizeIncident));
    } catch {
      setIncidents([]);
    } finally {
      setIncidentsLoading(false);
    }
  }, [selectedChild]);

  useEffect(() => { loadAbsences(); }, [loadAbsences]);
  useEffect(() => { loadIncidents(); }, [loadIncidents]);

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('parent.childrenPage.title')}</h1>
        <p className="page-header__sub">
          {t('parent.childrenPage.subtitle')}
        </p>
      </header>

      {/* Liste de tous les enfants */}
      <GlassCard style={{ marginBottom: '1.25rem' }}>
        <h3 className="card-title">{t('parent.childrenPage.childrenList')}</h3>
        {myChildren.length === 0 ? (
          <p className="empty-msg">{t('parent.childrenPage.noChildren')}</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
            {myChildren.map((c) => (
              <div
                key={c.id}
                className="glass-card"
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem' }}
              >
                <div>
                  <strong>{c.first_name} {c.last_name}</strong>
                  {c.class_name && (
                    <span className="text-muted" style={{ marginInlineStart: '0.75rem', fontSize: '0.83rem' }}>
                      {c.class_name}
                    </span>
                  )}
                  <span className="text-muted" style={{ marginInlineStart: '0.75rem', fontSize: '0.78rem', fontFamily: 'monospace' }}>
                    {c.matricule}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      <ChildSelector className="child-selector--spaced" />

      {selectedChild && (
        <>
          {/* ── Absences ── */}
          <GlassCard style={{ marginBottom: '1.25rem' }}>
            <div
              style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem',
              }}
            >
              <h3 className="card-title" style={{ margin: 0 }}>
                {t('parent.childrenPage.absencesTitle')} — {selectedChild.first_name} {selectedChild.last_name}
              </h3>
              <label
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                  fontSize: '0.88rem', color: 'var(--text-secondary)',
                }}
              >
                {t('parent.childrenPage.dateLabel')} :
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  style={{
                    padding: '0.35rem 0.65rem',
                    borderRadius: 'var(--radius-lg, 8px)',
                    border: '1px solid var(--border-color, rgba(0,0,0,0.15))',
                    background: 'var(--card-bg, #fff)',
                    color: 'var(--text-primary)',
                    fontSize: '0.85rem',
                  }}
                />
              </label>
            </div>

            {absencesLoading ? (
              <p className="empty-msg">{t('parent.childrenPage.loading')}</p>
            ) : absences.length === 0 ? (
              <p className="empty-msg">
                {t('parent.childrenPage.noAbsences')} {dateFilter}.
              </p>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-color, rgba(0,0,0,0.1))' }}>
                    <th style={{ textAlign: 'start', padding: '0.5rem 0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      {t('parent.childrenPage.colStudent')}
                    </th>
                    <th style={{ textAlign: 'start', padding: '0.5rem 0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      {t('parent.childrenPage.colSubject')}
                    </th>
                    <th style={{ textAlign: 'center', padding: '0.5rem 0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      {t('parent.childrenPage.colJustified')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {absences.map((a) => (
                    <tr key={a.id} style={{ borderBottom: '1px solid var(--border-color, rgba(0,0,0,0.06))' }}>
                      <td style={{ padding: '0.6rem 0.75rem' }}>
                        {selectedChild.first_name} {selectedChild.last_name}
                      </td>
                      <td style={{ padding: '0.6rem 0.75rem', color: a.subject_name ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                        {a.subject_name || <span className="text-muted">{t('parent.childrenPage.fullDay')}</span>}
                      </td>
                      <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center' }}>
                        {a.is_justified
                          ? <span className="status-pill status-pill--paid">{t('parent.childrenPage.justified')}</span>
                          : <span className="status-pill status-pill--overdue">{t('parent.childrenPage.notJustified')}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </GlassCard>

          {/* ── Incidents ── */}
          <GlassCard>
            <h3 className="card-title" style={{ marginBottom: '0.85rem' }}>
              {t('parent.childrenPage.incidentsTitle')} — {selectedChild.first_name} {selectedChild.last_name}
            </h3>
            {incidentsLoading ? (
              <p className="empty-msg">{t('parent.childrenPage.loading')}</p>
            ) : incidents.length === 0 ? (
              <p className="empty-msg">{t('parent.childrenPage.noIncidents')}</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {incidents.map((inc) => {
                  const sev = SEVERITY_MAP[inc.severity] || { label: inc.severity || '—', cls: 'status-pill--pending' };
                  return (
                    <div key={inc.id} className="glass-card" style={{ padding: '0.75rem 1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                        <div>
                          <strong style={{ fontSize: '0.9rem' }}>{inc.title || t('parent.childrenPage.incident')}</strong>
                          {inc.description && (
                            <p style={{ margin: '0.2rem 0 0', fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                              {inc.description}
                            </p>
                          )}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.25rem', flexShrink: 0 }}>
                          <span className={`status-pill ${sev.cls}`}>{sev.label}</span>
                          <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                            {inc.date || inc.created_at?.slice(0, 10) || '—'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </GlassCard>
        </>
      )}
    </div>
  );
}
