import React from 'react';
import { useMedrasty } from '../../context/MedrastyContext';
import { useLanguage } from '../../context/LanguageContext';

export default function DashboardAside() {
  const { institutions } = useMedrasty();
  const { t } = useLanguage();

  const total      = institutions.length;
  const active     = institutions.filter((i) => i.is_active).length;
  const inactive   = total - active;
  const schools    = institutions.filter((i) => i.type === 'school').length;
  const univs      = institutions.filter((i) => i.type === 'university').length;
  const schoolPct  = total ? Math.round((schools / total) * 100) : 0;
  const univPct    = total ? Math.round((univs   / total) * 100) : 0;
  const activePct  = total ? Math.round((active  / total) * 100) : 0;

  const recent = [...institutions]
    .sort((a, b) => b.id - a.id)
    .slice(0, 4);

  const COLORS = ['#465fff', '#12b76a', '#fb6514', '#7592ff'];

  return (
    <>
      {/* ——— Carte balance / résumé ——— */}
      <div className="sa-balance-card">
        <div className="sa-balance-card__amount">{total}</div>
        <div className="sa-balance-card__label">{t('dashboard.kpi.total')}</div>

        <div className="sa-balance-card__rows">
          <div className="sa-balance-card__row">
            <span className="sa-balance-card__row-label">
              <span className="sa-balance-card__dot" style={{ background: '#a3e635' }} />
              {t('dashboard.active')}
            </span>
            <span className="sa-balance-card__row-value">+{active}</span>
          </div>
          <div className="sa-balance-card__row">
            <span className="sa-balance-card__row-label">
              <span className="sa-balance-card__dot" style={{ background: '#fca5a5' }} />
              {t('dashboard.inactive')}
            </span>
            <span className="sa-balance-card__row-value">-{inactive}</span>
          </div>
          <div className="sa-balance-card__row">
            <span className="sa-balance-card__row-label">
              <span className="sa-balance-card__dot" style={{ background: '#fde68a' }} />
              {t('dashboard.kpi.schools')}
            </span>
            <span className="sa-balance-card__row-value">{schools}</span>
          </div>
        </div>

        <button className="sa-balance-card__btn" onClick={() => window.location.href = '/admin/institutions'}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M3 21h18M3 7l9-4 9 4M4 7v14M20 7v14M9 21V11h6v10"/>
          </svg>
          {t('dashboard.seeAll')}
        </button>
      </div>

      {/* ——— Ajouts récents ——— */}
      <div className="sa-activity-card">
        <div className="sa-activity-card__title">{t('dashboard.top10Sub')}</div>
        {recent.length === 0 ? (
          <p style={{ fontSize: '0.8rem', color: '#9ca3af' }}>{t('dashboard.empty')}</p>
        ) : (
          recent.map((inst, i) => (
            <div key={inst.id} className="sa-activity-item">
              <span className="sa-activity-item__dot" style={{ background: COLORS[i % COLORS.length] }} />
              <span className="sa-activity-item__name" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {inst.name}
              </span>
              <span className="sa-activity-item__value">
                {inst.is_active ? '✓' : '—'}
              </span>
            </div>
          ))
        )}
      </div>

      {/* ——— Répartition par type ——— */}
      <div className="sa-stats-card">
        <div className="sa-stats-card__title">
          {t('dashboard.kpi.total')}
          <span className="sa-stats-badge">{activePct}% {t('dashboard.active')}</span>
        </div>
        <div className="sa-stats-bar">
          <div className="sa-stats-bar__row">
            <div className="sa-stats-bar__meta">
              <span>{t('dashboard.kpi.schools')}</span>
              <span>{schoolPct}%</span>
            </div>
            <div className="sa-stats-bar__track">
              <div className="sa-stats-bar__fill" style={{ width: `${schoolPct}%`, background: '#fb6514' }} />
            </div>
          </div>
          <div className="sa-stats-bar__row">
            <div className="sa-stats-bar__meta">
              <span>{t('dashboard.kpi.universities')}</span>
              <span>{univPct}%</span>
            </div>
            <div className="sa-stats-bar__track">
              <div className="sa-stats-bar__fill" style={{ width: `${univPct}%`, background: '#465fff' }} />
            </div>
          </div>
          <div className="sa-stats-bar__row">
            <div className="sa-stats-bar__meta">
              <span>{t('dashboard.active')}</span>
              <span>{activePct}%</span>
            </div>
            <div className="sa-stats-bar__track">
              <div className="sa-stats-bar__fill" style={{ width: `${activePct}%`, background: '#12b76a' }} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
