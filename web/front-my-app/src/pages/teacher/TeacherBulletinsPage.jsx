import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTeacher } from '../../context/TeacherContext';
import { useLanguage } from '../../context/LanguageContext';
import GlassCard from '../../components/GlassCard';

export default function TeacherBulletinsPage() {
  const { formOptions, academicYear, fetchProgressCards, loading } = useTeacher();
  const { t } = useLanguage();

  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedPeriodId, setSelectedPeriodId] = useState('');
  const [cards, setCards] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  // Classes uniques depuis formOptions
  const classOptions = useMemo(() => {
    const map = {};
    formOptions.forEach((o) => {
      if (o.class_id && !map[o.class_id])
        map[o.class_id] = { id: o.class_id, name: o.class_name };
    });
    return Object.values(map);
  }, [formOptions]);

  // Périodes pour la classe sélectionnée (toutes les périodes uniques)
  const periodOptions = useMemo(() => {
    const entries = formOptions.filter((o) => String(o.class_id) === String(selectedClassId));
    const map = {};
    entries.forEach((o) => {
      (o.periods || []).forEach((p) => { if (!map[p.id]) map[p.id] = p; });
    });
    return Object.values(map).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [formOptions, selectedClassId]);

  // structured_subject_id + academic_year_id pour la classe sélectionnée
  const matchedOption = useMemo(
    () => formOptions.find((o) => String(o.class_id) === String(selectedClassId)),
    [formOptions, selectedClassId]
  );

  // Reset period when class changes
  useEffect(() => {
    setSelectedPeriodId('');
    setCards([]);
  }, [selectedClassId]);

  const loadCards = useCallback(async () => {
    if (!selectedClassId || !selectedPeriodId || !matchedOption) { setCards([]); return; }
    setLoadingData(true);
    try {
      const result = await fetchProgressCards(
        matchedOption.subject_id,
        selectedPeriodId,
        matchedOption.academic_year_id || academicYear?.id
      );
      setCards(Array.isArray(result?.cards) ? result.cards : []);
    } catch {
      setCards([]);
    } finally {
      setLoadingData(false);
    }
  }, [selectedClassId, selectedPeriodId, matchedOption, academicYear, fetchProgressCards]);

  useEffect(() => {
    loadCards();
  }, [selectedClassId, selectedPeriodId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="page">
        <header className="page-header"><h1>{t('ui.bulletins.title')}</h1></header>
        <p style={{ padding: '2rem', opacity: 0.6 }}>{t('common.loadingShort')}</p>
      </div>
    );
  }

  const selectedPeriodName = periodOptions.find((p) => String(p.id) === String(selectedPeriodId))?.name || '';

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('ui.bulletins.title')}</h1>
        <p className="page-header__sub">{t('ui.bulletins.subtitle')}</p>
      </header>

      {/* Filtres */}
      <GlassCard style={{ marginBottom: '1.25rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="field">
            <label style={labelStyle}>{t('common.class')}</label>
            <select value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)} style={selectStyle}>
              <option value="">{t('ui.bulletins.selectClass')}</option>
              {classOptions.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label style={labelStyle}>{t('common.period')}</label>
            <select
              value={selectedPeriodId}
              onChange={(e) => setSelectedPeriodId(e.target.value)}
              style={selectStyle}
              disabled={!selectedClassId || periodOptions.length === 0}
            >
              <option value="">{t('ui.bulletins.selectPeriod')}</option>
              {periodOptions.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        </div>
      </GlassCard>

      {/* Contenu */}
      <GlassCard>
        {loadingData ? (
          <p style={{ padding: '1rem', opacity: 0.6 }}>{t('common.loadingShort')}</p>
        ) : !selectedClassId || !selectedPeriodId ? (
          <p style={{ padding: '1rem', opacity: 0.5 }}>{t('ui.bulletins.selectHint')}</p>
        ) : cards.length === 0 ? (
          <p style={{ padding: '1rem', opacity: 0.5 }}>{t('ui.bulletins.noData')}</p>
        ) : (
          <>
            {selectedPeriodName && (
              <p style={{ fontSize: '0.85rem', opacity: 0.6, marginBottom: '1rem' }}>
                Période : <strong>{selectedPeriodName}</strong>
              </p>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem' }}>
              {cards.map((card) => {
                const pct = card.total_students > 0
                  ? Math.round((card.graded_students / card.total_students) * 100)
                  : 0;
                const isComplete = pct === 100;
                return (
                  <div key={card.class_id} style={cardStyle}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '1rem' }}>{card.class_name}</div>
                        {card.context_label && (
                          <div style={{ fontSize: '0.8rem', opacity: 0.6, marginTop: '0.1rem' }}>{card.context_label}</div>
                        )}
                      </div>
                      <span style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        padding: '0.2rem 0.6rem',
                        borderRadius: '999px',
                        background: isComplete ? '#dcfce7' : '#fef3c7',
                        color: isComplete ? '#16a34a' : '#92400e',
                      }}>
                        {pct}%
                      </span>
                    </div>

                    {/* Barre de progression */}
                    <div style={{ background: 'rgba(0,0,0,0.08)', borderRadius: '999px', height: '6px', margin: '0.75rem 0' }}>
                      <div style={{
                        height: '100%',
                        borderRadius: '999px',
                        width: `${pct}%`,
                        background: isComplete ? '#16a34a' : '#465fff',
                        transition: 'width 0.4s ease',
                      }} />
                    </div>

                    <div style={{ fontSize: '0.85rem', opacity: 0.7 }}>
                      <strong style={{ opacity: 1 }}>{card.graded_students}</strong> / {card.total_students} {t('ui.bulletins.studentsGraded')}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Résumé global */}
            <div style={{ marginTop: '1.5rem', padding: '0.75rem 1rem', background: 'rgba(70,95,255,0.06)', borderRadius: '0.75rem', fontSize: '0.85rem' }}>
              {(() => {
                const totalGraded = cards.reduce((s, c) => s + (c.graded_students || 0), 0);
                const totalStudents = cards.reduce((s, c) => s + (c.total_students || 0), 0);
                return (
                  <span>
                    Total : <strong>{totalGraded}</strong> / {totalStudents} élèves notés sur {cards.length} classe{cards.length !== 1 ? 's' : ''}
                  </span>
                );
              })()}
            </div>
          </>
        )}
      </GlassCard>
    </div>
  );
}

const labelStyle = {
  display: 'block',
  fontSize: '0.85rem',
  fontWeight: 600,
  marginBottom: '0.35rem',
  opacity: 0.75,
};

const selectStyle = {
  width: '100%',
  padding: '0.5rem 0.75rem',
  borderRadius: '0.5rem',
  border: '1px solid rgba(0,0,0,0.15)',
  background: 'transparent',
  fontSize: '0.9rem',
};

const cardStyle = {
  padding: '1rem 1.25rem',
  borderRadius: '0.75rem',
  border: '1px solid rgba(0,0,0,0.08)',
  background: 'rgba(255,255,255,0.5)',
};
