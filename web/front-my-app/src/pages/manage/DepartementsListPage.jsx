import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useMedrasty } from '../../context/MedrastyContext';
import UniversitySelect from './UniversitySelect';
import GlassCard from '../../components/GlassCard';

export default function DepartementsListPage() {
  const { t } = useLanguage();
  const { onboardingUniversityId, setOnboardingUniversityId, departments, specialities, institutions } = useMedrasty();
  const [univId, setUnivId] = useState(onboardingUniversityId || '');

  const activeUniv = univId || onboardingUniversityId;
  const depts = departments.filter(
    (d) => d.institution_id === activeUniv || d.institution_id === Number(activeUniv)
  );
  const univName = institutions.find((i) => String(i.id) === String(activeUniv))?.name || '';

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('depts.listTitle') || 'Liste des départements'}</h1>
          <p className="page-header__sub">
            {t('depts.listSubtitle') || 'Départements et spécialités par université'}{' '}
            <Link to="/admin/departements">{t('depts.manageLink') || 'Gérer les départements'}</Link>
          </p>
        </div>
      </header>

      {/* Sélecteur université */}
      <GlassCard className="form-section" style={{ marginBottom: '1.25rem' }}>
        <UniversitySelect
          value={activeUniv}
          onChange={(id) => {
            setUnivId(id);
            setOnboardingUniversityId(id);
          }}
        />
      </GlassCard>

      {activeUniv && (
        <div className="ti-card">
          <div className="ti-card__header">
            <h5 className="ti-card__title">
              {univName
                ? `${t('depts.deptsOf') || 'Départements de'} ${univName}`
                : t('depts.listTitle') || 'Départements'}
            </h5>
            <span className="ti-badge ti-badge--univ">{depts.length} {t('depts.deptCount') || 'département(s)'}</span>
          </div>

          <div className="ti-card__body">
            {depts.length === 0 ? (
              <p style={{ color: '#6c757d', textAlign: 'center', padding: '2rem 0' }}>
                {t('depts.noDepts') || 'Aucun département pour cette université.'}
              </p>
            ) : (
              <div className="ti-table-wrap">
                <table className="ti-table">
                  <thead>
                    <tr>
                      <th>N°</th>
                      <th>{t('common.name') || 'Nom'}</th>
                      <th>{t('depts.specialities') || 'Spécialités'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {depts.map((dept, idx) => {
                      const specs = specialities.filter((s) => s.department_id === dept.id);
                      return (
                        <tr key={dept.id}>
                          <td className="ti-td--muted">{idx + 1}</td>
                          <td style={{ fontWeight: 600, color: '#2b2f4c' }}>{dept.name}</td>
                          <td>
                            {specs.length === 0 ? (
                              <span className="ti-td--muted">—</span>
                            ) : (
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                {specs.map((s) => (
                                  <span key={s.id} className="dept-spec-tag">
                                    {s.name}
                                    {s.code && <code style={{ marginInlineStart: 4, fontSize: 11, color: '#6c757d' }}>[{s.code}]</code>}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {!activeUniv && (
        <div className="ti-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#dee2e6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '1rem' }} aria-hidden>
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
          <p style={{ color: '#adb5bd', margin: 0 }}>
            {t('depts.selectUnivFirst') || 'Sélectionnez une université pour voir ses départements'}
          </p>
        </div>
      )}
    </div>
  );
}
