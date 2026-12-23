import React, { useCallback, useEffect, useState } from 'react';
import { useTeacher } from '../../context/TeacherContext';
import { useLanguage } from '../../context/LanguageContext';
import GlassCard from '../../components/GlassCard';

function ProgressBar({ value, total }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  const color = pct >= 80 ? '#12b76a' : pct >= 50 ? '#f8c136' : '#f04438';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 160 }}>
      <div style={{ flex: 1, height: 8, background: 'rgba(0,0,0,0.1)', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 4, transition: 'width 0.3s' }} />
      </div>
      <span style={{ fontSize: '0.82rem', whiteSpace: 'nowrap', color }}>{value}/{total} ({pct}%)</span>
    </div>
  );
}

export default function TeacherClassesPage() {
  const { t } = useLanguage();
  const { school, formOptions, fetchProgressCards, loading } = useTeacher();
  const isUniversity = school?.type === 'university';

  const [progressMap, setProgressMap] = useState({});
  const [loadingProgress, setLoadingProgress] = useState(false);

  const loadProgress = useCallback(async () => {
    if (!formOptions.length) return;
    setLoadingProgress(true);
    const results = await Promise.all(
      formOptions.map(async (o) => {
        const key = `${o.class_id}_${o.subject_id}`;
        const firstPeriodId = o.periods?.[0]?.id;
        if (!firstPeriodId) return { key, cards: [] };
        try {
          const data = await fetchProgressCards(o.subject_id, firstPeriodId, o.academic_year_id);
          return { key, cards: Array.isArray(data?.cards) ? data.cards : [] };
        } catch {
          return { key, cards: [] };
        }
      })
    );
    const map = {};
    results.forEach(({ key, cards }) => {
      const total  = cards.reduce((s, c) => s + (c.total_students  ?? 0), 0);
      const graded = cards.reduce((s, c) => s + (c.graded_students ?? 0), 0);
      map[key] = { graded, total };
    });
    setProgressMap(map);
    setLoadingProgress(false);
  }, [formOptions, fetchProgressCards]);

  useEffect(() => {
    if (!loading) loadProgress();
  }, [loading, loadProgress]);

  if (loading) {
    return (
      <div className="page">
        <header className="page-header"><h1>{t('teacher.classesPage.title')}</h1></header>
        <p style={{ padding: '2rem', opacity: 0.6 }}>{t('teacher.classesPage.loading')}</p>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('teacher.classesPage.title')}</h1>
          <p className="page-header__sub">{t('teacher.classesPage.subtitle')}</p>
        </div>
      </header>

      <GlassCard>
        {formOptions.length === 0 ? (
          <p style={{ padding: '1rem', opacity: 0.6 }}>{t('teacher.classesPage.noClasses')}</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid rgba(0,0,0,0.08)' }}>
                  <th style={thStyle}>{t('teacher.classesPage.colClass')}</th>
                  <th style={thStyle}>{t('teacher.classesPage.colSubject')}</th>
                  {isUniversity ? (
                    <>
                      <th style={thStyle}>{t('teacher.classesPage.colDept')}</th>
                      <th style={thStyle}>{t('teacher.classesPage.colSpecialty')}</th>
                    </>
                  ) : (
                    <>
                      <th style={thStyle}>{t('teacher.classesPage.colLevel')}</th>
                      <th style={thStyle}>{t('teacher.classesPage.colCycle')}</th>
                    </>
                  )}
                  <th style={thStyle}>{t('teacher.classesPage.colProgress')}</th>
                </tr>
              </thead>
              <tbody>
                {formOptions.map((a) => {
                  const key = `${a.class_id}_${a.subject_id}`;
                  const prog = progressMap[key];
                  return (
                    <tr key={key} style={{ borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                      <td style={tdStyle}><strong>{a.class_name}</strong></td>
                      <td style={tdStyle}>{a.subject_name}</td>
                      {isUniversity ? (
                        <>
                          <td style={tdStyle}>{a.department_name || '—'}</td>
                          <td style={tdStyle}>{a.specialty_name || '—'}</td>
                        </>
                      ) : (
                        <>
                          <td style={tdStyle}>{a.level_name || '—'}</td>
                          <td style={tdStyle}>{a.cycle_name || '—'}</td>
                        </>
                      )}
                      <td style={tdStyle}>
                        {loadingProgress ? (
                          <span style={{ opacity: 0.5 }}>…</span>
                        ) : prog ? (
                          <ProgressBar value={prog.graded} total={prog.total} />
                        ) : (
                          <span style={{ opacity: 0.4 }}>—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </div>
  );
}

const thStyle = {
  padding: '0.75rem 1rem',
  textAlign: 'start',
  fontWeight: 600,
  fontSize: '0.82rem',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  opacity: 0.7,
};

const tdStyle = {
  padding: '0.75rem 1rem',
  verticalAlign: 'middle',
};
