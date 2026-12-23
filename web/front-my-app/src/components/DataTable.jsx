import React from 'react';
import { useLanguage } from '../context/LanguageContext';

export default function DataTable({
  columns,
  rows,
  emptyMessage,
  onRowClick,
  getRowClassName,
}) {
  const { t } = useLanguage();
  if (!rows?.length) {
    return <p className="empty-msg">{emptyMessage ?? t('ui.comp.noData')}</p>;
  }

  return (
    <div className="table-wrap glass-card">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key}>{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const rowClass = [
              onRowClick ? 'data-table__row--clickable' : '',
              getRowClassName?.(row) || '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <tr
                key={row.id ?? row.key}
                className={rowClass || undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {columns.map((col) => (
                  <td key={col.key}>
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
