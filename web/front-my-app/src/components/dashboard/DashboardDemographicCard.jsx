import React, { useMemo } from 'react';
import { useMedrasty } from '../../context/MedrastyContext';

function TypeRow({ emoji, label, count, percent }) {
  return (
    <div className="dash-demo-row">
      <div className="dash-demo-row__left">
        <span className="dash-demo-row__emoji">{emoji}</span>
        <div>
          <p className="dash-demo-row__title">{label}</p>
          <span className="dash-demo-row__count">{count} institutions</span>
        </div>
      </div>
      <div className="dash-demo-row__bar-wrap">
        <div className="dash-demo-row__track">
          <div className="dash-demo-row__fill" style={{ width: `${percent}%` }} />
        </div>
        <span className="dash-demo-row__pct">{percent}%</span>
      </div>
    </div>
  );
}

export default function DashboardDemographicCard() {
  const { institutions } = useMedrasty();

  const { schools, universities, schoolPct, univPct } = useMemo(() => {
    const s = institutions.filter((i) => i.type === 'school').length;
    const u = institutions.filter((i) => i.type === 'university').length;
    const t = s + u || 1;
    return {
      schools: s,
      universities: u,
      schoolPct: Math.round((s / t) * 100),
      univPct: Math.round((u / t) * 100),
    };
  }, [institutions]);

  return (
    <div className="dash-panel glass-card">
      <div className="dash-panel__head">
        <div>
          <h3>Répartition des institutions</h3>
          <p className="dash-panel__sub">Vue globale par type d&apos;établissement</p>
        </div>
      </div>
      <div className="dash-demo-visual">
        <div
          className="dash-demo-ring"
          style={{
            background: `conic-gradient(#465fff 0% ${schoolPct}%, #38bdf8 ${schoolPct}% 100%)`,
          }}
          aria-hidden="true"
        />
        <p className="dash-demo-ring-legend">
          <span>🏫 {schoolPct}%</span>
          <span>🎓 {univPct}%</span>
        </p>
      </div>
      <div className="dash-demo-list">
        <TypeRow emoji="🏫" label="Écoles" count={schools} percent={schoolPct} />
        <TypeRow emoji="🎓" label="Universités" count={universities} percent={univPct} />
      </div>
    </div>
  );
}
