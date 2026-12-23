import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useMedrasty } from '../../context/MedrastyContext';

export default function DashboardRecentInstitutions() {
  const { t } = useLanguage();
  const { institutions } = useMedrasty();
  const recent = [...institutions]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 5);

  const statusLabel = (inst) => {
    if (!inst.is_active) return { text: 'Inactif', className: 'badge--off' };
    return { text: 'Actif', className: 'badge--ok' };
  };

  return (
    <div className="dash-panel glass-card dash-panel--table">
      <div className="dash-panel__head dash-panel__head--actions">
        <h3>{t('dashboard.recentInstitutions')}</h3>
        <div className="dash-panel__actions">
          <Link to="/admin/institutions" className="btn btn--ghost btn--sm">
            {t('dashboard.allInstitutionsLink')}
          </Link>
        </div>
      </div>
      <div className="table-wrap">
        <table className="data-table dash-recent-table">
          <thead>
            <tr>
              <th>Institution</th>
              <th>Type</th>
              <th>Directeur</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {recent.length === 0 ? (
              <tr>
                <td colSpan={4} className="empty-msg">
                  Aucune institution.{' '}
                  <Link to="/admin/institution">Créer une institution</Link>
                </td>
              </tr>
            ) : (
              recent.map((inst) => {
                const st = statusLabel(inst);
                return (
                  <tr key={inst.id}>
                    <td>
                      <div className="dash-recent-inst">
                        <span className="dash-recent-inst__logo">{inst.logo || '🏢'}</span>
                        <div>
                          <strong>{inst.name}</strong>
                          <span>{inst.code}</span>
                        </div>
                      </div>
                    </td>
                    <td>{inst.type === 'university' ? 'Université' : 'École'}</td>
                    <td>{inst.director_name}</td>
                    <td>
                      <span className={`badge ${st.className}`}>{st.text}</span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
