import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParent } from '../../context/ParentContext';
import { useLanguage } from '../../context/LanguageContext';
import GlassCard from '../../components/GlassCard';

function cycleLabel(cycle, t) {
  const map = {
    primary:  'parent.dashboard.cyclePrimary',
    college:  'parent.dashboard.cycleCollege',
    lycee:    'parent.dashboard.cycleLycee',
    licence:  'parent.dashboard.cycleLicence',
    master:   'parent.dashboard.cycleMaster',
    doctorat: 'parent.dashboard.cycleDoctorat',
  };
  return cycle && map[cycle] ? t(map[cycle]) : (cycle || '');
}

function universityDegreeLabel(levelName, t) {
  if (!levelName) return '';
  const upper = levelName.toUpperCase();
  if (upper.startsWith('L')) return t('parent.dashboard.cycleLicence');
  if (upper.startsWith('M')) return t('parent.dashboard.cycleMaster');
  if (upper.startsWith('D')) return t('parent.dashboard.cycleDoctorat');
  return '';
}

function periodLabel(name, idx, isUniversity, t) {
  if (name) return name;
  return isUniversity
    ? `${t('parent.dashboard.semestre')} ${idx + 1}`
    : `${t('parent.dashboard.trimestre')} ${idx + 1}`;
}

function AvgCard({ label, average, rank, classSize, t }) {
  const hasAvg = average != null;
  const hasRank = rank != null && classSize != null;
  return (
    <div className="dash-metric glass-card">
      <div className="dash-metric__body">
        <span className="dash-metric__label">{label}</span>
        <h4 className="dash-metric__value">
          {hasAvg
            ? <>{parseFloat(average).toFixed(2)}<span style={{ fontSize: '0.65em', opacity: 0.65 }}>/20</span></>
            : <span style={{ opacity: 0.4, fontSize: '0.85rem' }}>{t('parent.dashboard.notYet')}</span>}
        </h4>
        <span className="text-muted" style={{ fontSize: '0.72rem' }}>
          {hasRank ? `${t('parent.dashboard.rank')} ${rank}/${classSize}` : `${t('parent.dashboard.rank')} —/—`}
        </span>
      </div>
    </div>
  );
}

export default function ParentDashboardPage() {
  const { t } = useLanguage();
  const {
    school,
    profile,
    myChildren,
    selectedChild,
    selectedChildDashboard,
    setSelectedChildId,
    dashboardData,
    unreadNotificationCount,
  } = useParent();

  const isUniversity = school?.type === 'university';
  const today = new Date().toISOString().slice(0, 10);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const periodAverages = useMemo(() => {
    if (!selectedChildDashboard?.period_averages) return [];
    const maxPeriods = isUniversity ? 2 : 3;
    const avgs = selectedChildDashboard.period_averages.slice(0, maxPeriods);
    while (avgs.length < maxPeriods) avgs.push({ period_name: null, general_average: null, rank: null, class_size: null });
    return avgs;
  }, [selectedChildDashboard, isUniversity]);

  const childrenSummaries = useMemo(() =>
    myChildren.map((c) => {
      const dashChild = dashboardData?.children?.find((d) => d.id === c.id);
      const firstPeriod = dashChild?.period_averages?.[0] || null;
      return { child: c, dashChild, firstPeriod };
    }),
    [myChildren, dashboardData]
  );

  const absencesToday = selectedChildDashboard?.absences_today ?? 0;
  const incidentsCount = selectedChildDashboard?.incidents_count ?? 0;
  const childrenCount = dashboardData?.children_count ?? myChildren.length;

  return (
    <div className="page dashboard-page">
      {/* ── Header ── */}
      <header className="page-header">
        <div>
          <h1>{t('parent.dashboard.pageTitle')}</h1>
          <p className="page-header__sub">
            {t('parent.dashboard.welcome')} {profile.first_name} — {school.name}
          </p>
        </div>

        {myChildren.length > 1 && (
          <div ref={dropRef} style={{ position: 'relative' }}>
            <button
              type="button"
              className="btn btn--ghost"
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}
              onClick={() => setDropdownOpen((o) => !o)}
            >
              {selectedChild
                ? `${selectedChild.first_name} ${selectedChild.last_name}`
                : t('parent.dashboard.select')}
              <span style={{ fontSize: '0.65em', opacity: 0.6 }}>▼</span>
            </button>

            {dropdownOpen && (
              <div
                className="glass-card"
                style={{
                  position: 'absolute', insetInlineEnd: 0, top: 'calc(100% + 6px)',
                  minWidth: 320, zIndex: 200, padding: '0.4rem 0',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
                }}
              >
                {myChildren.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => { setSelectedChildId(c.id); setDropdownOpen(false); }}
                    style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      width: '100%', padding: '0.65rem 1.1rem', background: 'none', border: 'none',
                      cursor: 'pointer', gap: '1rem',
                      borderInlineStart: selectedChild?.id === c.id
                        ? '3px solid var(--color-primary, #465fff)'
                        : '3px solid transparent',
                    }}
                  >
                    <strong style={{ fontSize: '0.9rem', whiteSpace: 'nowrap' }}>
                      {c.first_name} {c.last_name}
                    </strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'end' }}>
                      {[
                        c.school_cycle === 'university'
                          ? universityDegreeLabel(c.level_name, t)
                          : cycleLabel(c.school_cycle, t),
                        c.level_name,
                        c.class_name,
                      ].filter(Boolean).join(' — ')}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </header>

      {/* ── Carte supérieure ── */}
      <div style={{ marginBottom: '1.5rem' }}>
        {isUniversity ? (
          <GlassCard style={{ padding: 0, overflow: 'hidden' }}>
            {/* Bannière */}
            <div style={{
              background: '#2b2f4c',
              padding: '1.25rem 1.75rem',
              display: 'flex', alignItems: 'center', gap: '1rem',
            }}>
              {profile.profile_photo ? (
                <img
                  src={profile.profile_photo}
                  alt={`${profile.first_name} ${profile.last_name}`}
                  style={{
                    width: 64, height: 64, borderRadius: '50%',
                    objectFit: 'cover', flexShrink: 0,
                    border: '3px solid rgba(255,255,255,0.8)',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
                  }}
                />
              ) : (
                <div style={{
                  width: 64, height: 64, borderRadius: '50%', flexShrink: 0,
                  background: 'rgba(255,255,255,0.2)',
                  border: '3px solid rgba(255,255,255,0.8)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontWeight: 700, fontSize: '1.6rem',
                }}>
                  {(profile.first_name?.[0] || '?').toUpperCase()}
                </div>
              )}
              <div>
                <div style={{ fontWeight: 800, fontSize: '1.15rem', color: '#fff', lineHeight: 1.2 }}>
                  {profile.first_name} {profile.last_name}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.75)', marginTop: '0.2rem' }}>
                  {t('parent.nav.home')}
                </div>
              </div>
            </div>

            {/* Corps : infos enfant + école */}
            <div style={{
              padding: '1.25rem 1.75rem',
              display: 'flex', alignItems: 'center',
              justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem',
            }}>
              {/* Badges cycle / niveau / classe */}
              {selectedChild && (
                <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                  {selectedChild.school_cycle && (
                    <div>
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 700, marginBottom: '0.2rem' }}>
                        {t('parent.dashboard.labelCycle')}
                      </div>
                      <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                        {selectedChild.school_cycle === 'university'
                          ? universityDegreeLabel(selectedChild.level_name, t)
                          : cycleLabel(selectedChild.school_cycle, t)}
                      </div>
                    </div>
                  )}
                  {selectedChild.level_name && (
                    <div>
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 700, marginBottom: '0.2rem' }}>
                        {t('parent.dashboard.labelLevel')}
                      </div>
                      <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                        {selectedChild.level_name}
                      </div>
                    </div>
                  )}
                  {selectedChild.class_name && (
                    <div>
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 700, marginBottom: '0.2rem' }}>
                        {t('parent.dashboard.labelClass')}
                      </div>
                      <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                        {selectedChild.class_name}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* École à droite */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginInlineStart: 'auto' }}>
                {school.logo ? (
                  <img
                    src={school.logo}
                    alt={school.name}
                    style={{
                      width: 38, height: 38, borderRadius: 8,
                      objectFit: 'contain', flexShrink: 0,
                      background: '#fff', padding: 3,
                      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                    }}
                  />
                ) : (
                  <div style={{
                    width: 38, height: 38, borderRadius: 8, flexShrink: 0,
                    background: 'linear-gradient(135deg, #465fff, #7c3aed)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '1.2rem',
                  }}>
                    🎓
                  </div>
                )}
                <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                  {school.name}
                </span>
              </div>
            </div>
          </GlassCard>
        ) : (
          <GlassCard
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '1rem',
              padding: '1rem 1.6rem', width: 'auto',
            }}
          >
            <span style={{ fontSize: '2rem' }}>👨‍👩‍👧</span>
            <div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {t('parent.dashboard.myChildren')}
              </div>
              <div style={{ fontWeight: 700, fontSize: '1.15rem' }}>
                {childrenCount} {childrenCount > 1 ? t('parent.dashboard.childrenEnrolled') : t('parent.dashboard.childEnrolled')}
              </div>
            </div>
          </GlassCard>
        )}
      </div>

      {/* ── Stats de l'enfant actif ── */}
      {!selectedChild ? (
        <p className="empty-msg">{t('parent.dashboard.noChildSelected')}</p>
      ) : (
        <>
          <GlassCard style={{ marginBottom: '1.5rem' }}>
            <h3 className="card-title" style={{ marginBottom: '1rem' }}>
              {selectedChild.first_name} {selectedChild.last_name}
              <span className="text-muted" style={{ fontWeight: 400, marginInlineStart: '0.6rem', fontSize: '0.85rem' }}>
                — {t('parent.dashboard.classLabel')} : {selectedChild.class_name || '—'}
              </span>
            </h3>

            <div className="dash-metrics">
              {periodAverages.map((p, i) => (
                <AvgCard
                  key={i}
                  label={`${t('parent.dashboard.generalAvg')} ${periodLabel(p.period_name, i, isUniversity, t)}`}
                  average={p.general_average}
                  rank={p.rank}
                  classSize={p.class_size}
                  t={t}
                />
              ))}

              {!isUniversity && (
                <div className="dash-metric glass-card">
                  <div className="dash-metric__body">
                    <span className="dash-metric__label">{t('parent.dashboard.absences')}</span>
                    <h4 className="dash-metric__value">{absencesToday}</h4>
                    <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                      {t('parent.dashboard.subjects')} · {today}
                    </span>
                  </div>
                </div>
              )}

              {!isUniversity && (
                <div className="dash-metric glass-card">
                  <div className="dash-metric__body">
                    <span className="dash-metric__label">{t('parent.dashboard.incidents')}</span>
                    <h4 className="dash-metric__value">{incidentsCount}</h4>
                  </div>
                </div>
              )}

              <div className="dash-metric glass-card">
                <div className="dash-metric__body">
                  <span className="dash-metric__label">{t('parent.dashboard.notifications')}</span>
                  <h4 className="dash-metric__value">{unreadNotificationCount}</h4>
                  <span className="text-muted" style={{ fontSize: '0.72rem' }}>{t('parent.dashboard.unread')}</span>
                </div>
              </div>
            </div>
          </GlassCard>

          {!isUniversity && (
            <GlassCard>
              <h3 className="card-title" style={{ marginBottom: '0.85rem' }}>
                {t('parent.dashboard.childrenList')}
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {childrenSummaries.map(({ child, firstPeriod }) => (
                  <div
                    key={child.id}
                    className="glass-card"
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '0.9rem 1.1rem', gap: '1rem',
                      borderInlineStart: selectedChild?.id === child.id
                        ? '3px solid var(--color-primary, #465fff)'
                        : '3px solid transparent',
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <strong>{child.first_name} {child.last_name}</strong>
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {[
                          child.school_cycle === 'university'
                            ? universityDegreeLabel(child.level_name, t)
                            : cycleLabel(child.school_cycle, t),
                          child.level_name,
                        ].filter(Boolean).join(' — ')}
                        {child.class_name ? ` — ${child.class_name}` : ''}
                      </span>
                      {firstPeriod?.general_average != null && (
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                          {t('parent.dashboard.avg')} {firstPeriod.period_name || 'T1'} : {parseFloat(firstPeriod.general_average).toFixed(2)}/20
                          {firstPeriod.rank != null && firstPeriod.class_size != null
                            ? ` — ${t('parent.dashboard.rank')} ${firstPeriod.rank}/${firstPeriod.class_size}`
                            : ` — ${t('parent.dashboard.rank')} —/—`}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn--sm btn--primary"
                      onClick={() => setSelectedChildId(child.id)}
                    >
                      {t('parent.dashboard.view')}
                    </button>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}
        </>
      )}
    </div>
  );
}
