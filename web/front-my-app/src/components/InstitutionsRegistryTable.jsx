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
}) {
  const { t } = useLanguage();

  if (!rows?.length) {
    return <p className="registry-table__empty">{emptyMessage}</p>;
  }

  return (
    <div className="registry-table">
      <div className="registry-table__scroll">
        <table className="registry-table__grid">
          <thead>
            <tr>
              <th>{t('institutions.colInstitution')}</th>
              <th>{t('institutions.colType')}</th>
              <th>{t('institutions.colDirector')}</th>
              <th>{t('institutions.colStatus')}</th>
              <th>{t('institutions.colPhone')}</th>
              <th>{t('institutions.colActions')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>
                  <div className="inst-cell">
                    <InstitutionAvatar institution={row} />
                    <div className="inst-cell__text">
                      <span className="inst-cell__name">{row.name}</span>
                      <span className="inst-cell__code">{row.code}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <span className={`badge ${row.type === 'school' ? 'badge--school' : 'badge--univ'}`}>
                    {row.type === 'school' ? t('institutions.typeSchool') : t('institutions.typeUniversity')}
                  </span>
                </td>
                <td>{row.director_name}</td>
                <td>
                  <span className={`badge ${row.is_active ? 'badge--ok' : 'badge--off'}`}>
                    {row.is_active ? t('institutions.active') : t('institutions.inactive')}
                  </span>
                </td>
                <td>{row.director_phone}</td>
                <td>
                  <RowActions>
                    <EditIconButton onClick={() => onEdit(row)} />
                    <ActiveToggleButton active={row.is_active} onClick={() => onToggle(row.id)} />
                    <DeleteIconButton onClick={() => onDelete(row.id)} />
                  </RowActions>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
