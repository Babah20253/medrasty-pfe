import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import InstitutionAvatar from '../InstitutionAvatar';
import { useMedrasty } from '../../context/MedrastyContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../ConfirmDialog';
import { BASE } from '../../utils/api';
import {
  ActiveToggleButton,
  DeleteIconButton,
  EditIconButton,
  RowActions,
} from '../actions/RowActionButtons';

function toAbsoluteLogo(logo) {
  if (!logo) return null;
  if (logo.startsWith('data:') || logo.startsWith('http://') || logo.startsWith('https://')) return logo;
  const path = logo.startsWith('/') ? logo : `/${logo}`;
  const withMedia = path.startsWith('/media/') ? path : `/media${path}`;
  return `${BASE}${withMedia}`;
}

export default function DashboardTopInstitutions({ statistics, onChanged }) {
  const { institutions, deleteInstitution, toggleInstitutionActive } = useMedrasty();
  const { t } = useLanguage();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [confirmId, setConfirmId] = useState(null);

  const top10 = useMemo(() => {
    if (statistics?.institutions_detail?.length) {
      // Les stats sont chargées une fois : on y superpose l'état actuel des institutions
      // (statut actif, suppression) pour que les actions se voient immédiatement.
      const live = new Map(institutions.map((i) => [i.id, i]));
      return statistics.institutions_detail
        .filter((inst) => !institutions.length || live.has(inst.id))
        .slice(0, 10)
        .map((inst) => ({
          ...inst,
          logo: toAbsoluteLogo(inst.logo),
          type: inst.school_type ?? inst.type,
          is_active: live.has(inst.id) ? live.get(inst.id).is_active : inst.is_active,
        }));
    }
    return [...institutions].sort((a, b) => a.id - b.id).slice(0, 10);
  }, [statistics, institutions]);

  const typeLabel = (type) =>
    type === 'school' ? t('dashboard.typeSchool') : t('dashboard.typeUniv');

  return (
    <div className="ti-card">
      <div className="ti-card__header">
        <h5 className="ti-card__title">{t('dashboard.top10Title')}</h5>
        <Link to="/admin/institutions" className="ti-card__see-all">
          {t('dashboard.seeAll')}
        </Link>
      </div>

      <div className="ti-card__body">
        <div className="ti-table-wrap">
          <table className="ti-table">
            <thead>
              <tr>
                <th>N°</th>
                <th>{t('dashboard.colName')}</th>
                <th className="ti-col-code">{t('dashboard.colCode')}</th>
                <th className="ti-col-type">{t('dashboard.colType')}</th>
                <th>{t('dashboard.colStatus')}</th>
                <th className="ti-col-students">{t('dashboard.colStudents')}</th>
                <th>{t('dashboard.colActions')}</th>
              </tr>
            </thead>
            <tbody>
              {top10.length === 0 ? (
                <tr>
                  <td colSpan={7} className="ti-empty">
                    {t('dashboard.empty')}{' '}
                    <Link to="/admin/institution">{t('dashboard.createOne')}</Link>
                  </td>
                </tr>
              ) : (
                top10.map((inst, index) => (
                  <tr key={inst.id}>
                    <td className="ti-td--muted">{index + 1}</td>
                    <td>
                      <div className="inst-name-cell">
                        <InstitutionAvatar institution={inst} size={36} />
                        <span className="inst-name-cell__text">{inst.name}</span>
                      </div>
                    </td>
                    <td className="ti-col-code"><code className="ti-code">{inst.code}</code></td>
                    <td className="ti-col-type">
                      <span className={`ti-badge ${inst.type === 'school' ? 'ti-badge--school' : 'ti-badge--univ'}`}>
                        {typeLabel(inst.type)}
                      </span>
                    </td>
                    <td>
                      <span className={`ti-badge ${inst.is_active ? 'ti-badge--active' : 'ti-badge--inactive'}`}>
                        {inst.is_active ? t('dashboard.active') : t('dashboard.inactive')}
                      </span>
                    </td>
                    <td className="ti-col-students ti-td--muted">
                      {inst.student_count != null ? inst.student_count : '—'}
                    </td>
                    <td>
                      <RowActions>
                        <EditIconButton onClick={() => navigate(`/admin/institution/edit/${inst.id}`)} />
                        <ActiveToggleButton
                          active={inst.is_active}
                          onClick={async () => {
                            try {
                              await toggleInstitutionActive(inst.id);
                              addToast(inst.is_active ? t('dashboard.toggledOff') : t('dashboard.toggledOn'));
                              onChanged?.();
                            } catch (err) {
                              addToast(err?.message || t('dashboard.errStatus'));
                            }
                          }}
                        />
                        <DeleteIconButton onClick={() => setConfirmId(inst.id)} />
                      </RowActions>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={!!confirmId}
        title={t('dashboard.deleteTitle')}
        message={t('dashboard.deleteMsg')}
        confirmLabel={t('dashboard.deleteConfirm')}
        variant="danger"
        onCancel={() => setConfirmId(null)}
        onConfirm={async () => {
          try {
            await deleteInstitution(confirmId);
            addToast(t('dashboard.deleted'));
            onChanged?.();
          } catch (err) {
            addToast(err.message || t('dashboard.errDelete'), 'error');
          }
          setConfirmId(null);
        }}
      />
    </div>
  );
}
