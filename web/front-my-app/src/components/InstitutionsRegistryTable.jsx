import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { ActiveToggleButton, DeleteIconButton, EditIconButton, RowActions } from './actions/RowActionButtons';
import InstitutionAvatar from './InstitutionAvatar';

export default function InstitutionsRegistryTable({
  rows,
  emptyMessage,
  onEdit,
  onToggle,
  onDelete,
  onDocuments,
  title,
  desc,
}) {
  const { t } = useLanguage();

  return (
    <div className="ti-card">
      {(title || desc) && (
        <div className="ti-card__header">
          <div>
            <h5 className="ti-card__title">{title}</h5>
            {desc && <p className="ti-card__desc">{desc}</p>}
          </div>
        </div>
      )}

      <div className="ti-card__body">
        <div className="ti-table-wrap">
          <table className="ti-table">
            <thead>
              <tr>
                <th>N°</th>
                <th>{t('institutions.colInstitution')}</th>
                <th className="ti-col-type">{t('institutions.colType')}</th>
                <th className="ti-col-phone">{t('institutions.colPhone')}</th>
                <th className="ti-col-director">{t('institutions.colDirector')}</th>
                <th>{t('institutions.colStatus')}</th>
                <th className="ti-col-actions">{t('institutions.colActions')}</th>
              </tr>
            </thead>
            <tbody>
              {!rows?.length ? (
                <tr>
                  <td colSpan={7} className="ti-empty">{emptyMessage}</td>
                </tr>
              ) : (
                rows.map((row, index) => (
                  <tr key={row.id}>
                    <td className="ti-td--muted">{index + 1}</td>
                    <td>
                      <div className="inst-name-cell">
                        <InstitutionAvatar institution={row} size={36} />
                        <div className="inst-name-cell__info">
                          <span className="inst-name-cell__text">{row.name}</span>
                          <span className="inst-name-cell__code">{row.code}</span>
                        </div>
                      </div>
                    </td>
                    <td className="ti-col-type">
                      <span className={`ti-badge ${row.type === 'school' ? 'ti-badge--school' : 'ti-badge--univ'}`}>
                        {row.type === 'school' ? t('institutions.typeSchool') : t('institutions.typeUniversity')}
                      </span>
                    </td>
                    <td className="ti-col-phone ti-td--muted">{row.phone || '—'}</td>
                    <td className="ti-col-director ti-td--muted">{row.director_name || '—'}</td>
                    <td>
                      <span className={`ti-badge ${row.is_active ? 'ti-badge--active' : 'ti-badge--inactive'}`}>
                        {row.is_active ? t('institutions.active') : t('institutions.inactive')}
                      </span>
                    </td>
                    <td>
                      <RowActions>
                        {onDocuments && (
                          <button type="button" className="btn-icon" title={t('instDocuments.docsBtn')} onClick={() => onDocuments(row.id)}>
                            <img src="/images/logo/ICONE-DOCLISTE.gif" alt="docs" style={{ width: 26, height: 26, objectFit: 'contain' }} />
                          </button>
                        )}
                        <EditIconButton onClick={() => onEdit(row)} />
                        <ActiveToggleButton active={row.is_active} onClick={() => onToggle(row.id)} />
                        <DeleteIconButton onClick={() => onDelete(row.id)} />
                      </RowActions>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
