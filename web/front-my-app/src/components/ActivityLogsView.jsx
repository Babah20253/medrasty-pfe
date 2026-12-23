import React, { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useMedrasty } from '../context/MedrastyContext';
import { apiGet } from '../utils/api';
import GlassCard from './GlassCard';
import { dateLocale } from '../i18n/dateLocale';

const PAGE_SIZE = 20;

const ACTION_COLORS = {
  create: { bg: '#dcfce7', color: '#15803d' },
  update: { bg: '#dbeafe', color: '#1d4ed8' },
  delete: { bg: '#fee2e2', color: '#dc2626' },
  upload: { bg: '#f3e8ff', color: '#7c3aed' },
};

const ACTIONS = ['create', 'update', 'delete', 'upload'];

const TARGET_TYPES = [
  'student', 'parent', 'class', 'student_document',
  'school_document', 'teaching_assignment', 'user',
];

// Secretary-specific target types (teacher+supervisor actions only)
const SECRETARY_TARGET_TYPES = ['grade', 'absence', 'incident'];
const SECRETARY_ACTIONS = ['create', 'update', 'delete'];

function ActionBadge({ action, label }) {
  const style = ACTION_COLORS[action] || { bg: '#f3f4f6', color: '#374151' };
  return (
    <span style={{
      display: 'inline-block',
      padding: '0.15rem 0.55rem',
      borderRadius: 99,
      fontSize: '0.78rem',
      fontWeight: 600,
      background: style.bg,
      color: style.color,
    }}>
      {label}
    </span>
  );
}

function FilterLabel({ children, label }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        {label}
      </span>
      {children}
    </label>
  );
}

function DatePicker({ value, onChange }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
      <input
        type="date"
        value={value}
        onChange={onChange}
        style={{
          padding: '0.45rem 0.6rem',
          border: '1.5px solid var(--color-border, #e5e7eb)',
          borderRadius: 8,
          fontSize: '0.85rem',
          background: 'var(--color-surface, #fff)',
          color: value ? 'var(--color-text)' : 'var(--color-muted)',
          outline: 'none',
          cursor: 'pointer',
          minWidth: 140,
        }}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange({ target: { value: '' } })}
          style={{
            border: 'none', background: 'none', cursor: 'pointer',
            color: 'var(--color-muted)', fontSize: '1.1rem', lineHeight: 1,
            padding: '0 2px',
          }}
          title="Effacer"
        >×</button>
      )}
    </div>
  );
}

export default function ActivityLogsView({ role = 'superadmin' }) {
  const { t } = useLanguage();
  const { institutions } = useMedrasty();

  const isSecretary = role === 'secretary';

  const [logs, setLogs] = useState([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [page, setPage] = useState(1);
  const [classes, setClasses] = useState([]);

  const [filterAction, setFilterAction] = useState('');
  const [filterTarget, setFilterTarget] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterSchool, setFilterSchool] = useState('');
  // Secretary-only filters
  const [filterSearch, setFilterSearch] = useState('');
  const [filterClassId, setFilterClassId] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [filterHour, setFilterHour] = useState('');

  useEffect(() => {
    if (isSecretary) {
      apiGet('/api/academics/classes/').then((d) => setClasses(Array.isArray(d) ? d : (d?.results || []))).catch(() => {});
    }
  }, [isSecretary]);

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  const fetchLogs = useCallback(async (signal) => {
    setLoading(true);
    setLoadError(false);
    try {
      const params = new URLSearchParams();
      params.set('page', page);
      params.set('page_size', PAGE_SIZE);
      if (filterAction) params.set('action', filterAction);
      if (filterTarget) params.set('target_type', filterTarget);
      if (!isSecretary && filterDate) params.set('date', filterDate);
      if (filterSchool && role === 'superadmin') params.set('school_id', filterSchool);
      // Secretary-specific
      if (isSecretary && filterSearch)   params.set('search', filterSearch);
      if (isSecretary && filterClassId)  params.set('class_id', filterClassId);
      if (isSecretary && filterDateFrom) params.set('date_from', filterDateFrom);
      if (isSecretary && filterDateTo)   params.set('date_to', filterDateTo);
      if (isSecretary && filterHour)     params.set('hour', filterHour);

      const data = await apiGet(`/api/activity-logs/?${params.toString()}`);
      if (signal?.aborted) return;
      setLogs(Array.isArray(data) ? data : (data?.results ?? []));
      setCount(typeof data?.count === 'number' ? data.count : (Array.isArray(data) ? data.length : 0));
    } catch {
      if (!signal?.aborted) setLoadError(true);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [page, filterAction, filterTarget, filterDate, filterSchool, role, isSecretary, filterSearch, filterClassId, filterDateFrom, filterDateTo, filterHour]);

  useEffect(() => {
    const controller = new AbortController();
    fetchLogs(controller.signal);
    return () => controller.abort();
  }, [fetchLogs]);

  const resetFilters = () => {
    setFilterAction('');
    setFilterTarget('');
    setFilterDate('');
    setFilterSchool('');
    setFilterSearch('');
    setFilterClassId('');
    setFilterDateFrom('');
    setFilterDateTo('');
    setFilterHour('');
    setPage(1);
  };

  const hasFilter = filterAction || filterTarget || filterDate || filterSchool || filterSearch || filterClassId || filterDateFrom || filterDateTo || filterHour;

  // Traduction locale prioritaire ; sinon libellé du serveur ; sinon code brut
  const actionLabel = (action) => { const k = `activityLogs.action_${action}`; const v = t(k); return v === k ? null : v; };
  const targetLabel = (type) => t(`activityLogs.target_${type}`) || type;
  const roleLabel = (r) => t(`activityLogs.role_${r}`) || r;

  const formatDate = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString(dateLocale()) + ' ' + d.toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div>
      {/* ——— Filters ——— */}
      <GlassCard style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end' }}>

          {/* Secretary: search by name */}
          {isSecretary && (
            <FilterLabel label={t('activityLogs.filterSearch') || 'Nom'}>
              <input
                type="text"
                className="search-input"
                placeholder={t('activityLogs.searchPlaceholder')}
                value={filterSearch}
                onChange={(e) => { setFilterSearch(e.target.value); setPage(1); }}
                style={{ fontSize: '0.85rem', minWidth: 180 }}
              />
            </FilterLabel>
          )}

          {/* Date unique (admin/superadmin) */}
          {!isSecretary && (
            <FilterLabel label={t('activityLogs.filterDate')}>
              <DatePicker value={filterDate} onChange={(e) => { setFilterDate(e.target.value); setPage(1); }} />
            </FilterLabel>
          )}

          {/* Secretary: date range */}
          {isSecretary && (
            <>
              <FilterLabel label={t('activityLogs.filterDateFrom') || 'Depuis'}>
                <DatePicker value={filterDateFrom} onChange={(e) => { setFilterDateFrom(e.target.value); setPage(1); }} />
              </FilterLabel>
              <FilterLabel label={t('activityLogs.filterDateTo') || "Jusqu'à"}>
                <DatePicker value={filterDateTo} onChange={(e) => { setFilterDateTo(e.target.value); setPage(1); }} />
              </FilterLabel>
            </>
          )}

          <FilterLabel label={t('activityLogs.filterAction')}>
            <select className="search-input" value={filterAction} onChange={(e) => { setFilterAction(e.target.value); setPage(1); }} style={{ fontSize: '0.85rem' }}>
              <option value="">{t('common.all')}</option>
              {(isSecretary ? SECRETARY_ACTIONS : ACTIONS).map((a) => <option key={a} value={a}>{actionLabel(a) || a}</option>)}
            </select>
          </FilterLabel>

          <FilterLabel label={t('activityLogs.filterTarget')}>
            <select className="search-input" value={filterTarget} onChange={(e) => { setFilterTarget(e.target.value); setPage(1); }} style={{ fontSize: '0.85rem' }}>
              <option value="">{t('common.all')}</option>
              {(isSecretary ? SECRETARY_TARGET_TYPES : TARGET_TYPES).map((tt) => <option key={tt} value={tt}>{targetLabel(tt)}</option>)}
            </select>
          </FilterLabel>

          {/* Secretary: filter by class */}
          {isSecretary && (
            <FilterLabel label={t('activityLogs.filterClass') || 'Classe'}>
              <select className="search-input" value={filterClassId} onChange={(e) => { setFilterClassId(e.target.value); setPage(1); }} style={{ fontSize: '0.85rem' }}>
                <option value="">{t('common.all')}</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </FilterLabel>
          )}

          {/* Secretary: filter by hour */}
          {isSecretary && (
            <FilterLabel label={t('activityLogs.filterHour') || 'Heure'}>
              <select className="search-input" value={filterHour} onChange={(e) => { setFilterHour(e.target.value); setPage(1); }} style={{ fontSize: '0.85rem' }}>
                <option value="">—</option>
                {Array.from({ length: 24 }, (_, i) => i).map((h) => (
                  <option key={h} value={h}>{String(h).padStart(2, '0')}h</option>
                ))}
              </select>
            </FilterLabel>
          )}

          {role === 'superadmin' && (
            <FilterLabel label={t('activityLogs.filterSchool')}>
              <select className="search-input" value={filterSchool} onChange={(e) => { setFilterSchool(e.target.value); setPage(1); }} style={{ fontSize: '0.85rem' }}>
                <option value="">{t('common.all')}</option>
                {institutions.map((inst) => <option key={inst.id} value={inst.id}>{inst.name}</option>)}
              </select>
            </FilterLabel>
          )}

          {hasFilter && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={resetFilters} style={{ alignSelf: 'flex-end' }}>
              {t('common.reset')}
            </button>
          )}
        </div>
      </GlassCard>

      {/* ——— Table ——— */}
      <GlassCard>
        {loading ? (
          <p style={{ color: 'var(--color-muted)' }}>{t('common.loading')}</p>
        ) : loadError ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <p style={{ color: 'var(--color-danger, #dc2626)' }}>{t('activityLogs.errorLoad')}</p>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => fetchLogs()}>
              {t('common.reset')}
            </button>
          </div>
        ) : logs.length === 0 ? (
          <p style={{ color: 'var(--color-muted)' }}>{t('activityLogs.noLogs')}</p>
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table" style={{ width: '100%', minWidth: 700 }}>
                <thead>
                  <tr>
                    <th>{t('activityLogs.colDate')}</th>
                    <th>{t('activityLogs.colUser')}</th>
                    {role === 'superadmin' && <th>{t('activityLogs.colSchool')}</th>}
                    <th>{t('activityLogs.colAction')}</th>
                    <th>{t('activityLogs.colTarget')}</th>
                    {isSecretary && <th>{t('activityLogs.colClass') || 'Classe'}</th>}
                    <th>{t('activityLogs.colDetail')}</th>
                    {!isSecretary && <th>{t('activityLogs.colIp')}</th>}
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem', color: 'var(--color-muted)' }}>
                        {formatDate(log.created_at)}
                      </td>
                      <td>
                        <div style={{ fontSize: '0.88rem', fontWeight: 500 }}>{log.user_name || '—'}</div>
                        {log.user_role && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-muted)' }}>{roleLabel(log.user_role)}</div>
                        )}
                      </td>
                      {role === 'superadmin' && (
                        <td style={{ fontSize: '0.82rem', color: 'var(--color-muted)' }}>{log.school_name || '—'}</td>
                      )}
                      <td>
                        <ActionBadge action={log.action} label={actionLabel(log.action) || log.action_display || log.action} />
                      </td>
                      <td style={{ fontSize: '0.85rem' }}>
                        <div>{log.target_name || '—'}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-muted)' }}>{targetLabel(log.target_type)}</div>
                      </td>
                      {isSecretary && (
                        <td style={{ fontSize: '0.82rem', color: 'var(--color-muted)' }}>{log.class_name || '—'}</td>
                      )}
                      <td style={{ fontSize: '0.82rem', maxWidth: 280 }}>
                        <div>{log.detail || '—'}</div>
                        {isSecretary && log.metadata && (
                          <div style={{ fontSize: '0.76rem', color: 'var(--color-muted)', marginTop: '0.2rem' }}>
                            {log.metadata.value !== undefined && <span>{t('activityLogs.metaNote')} <strong>{log.metadata.value}/20</strong> · </span>}
                            {log.metadata.type && <span>{t('activityLogs.metaType')} {log.metadata.type} · </span>}
                            {log.metadata.date && <span>{t('activityLogs.filterDate')} : {log.metadata.date}</span>}
                            {log.metadata.is_justified !== undefined && <span> · {log.metadata.is_justified ? `✅ ${t('activityLogs.justified')}` : `❌ ${t('activityLogs.notJustified')}`}</span>}
                          </div>
                        )}
                      </td>
                      {!isSecretary && (
                        <td style={{ fontSize: '0.78rem', color: 'var(--color-muted)', whiteSpace: 'nowrap' }}>{log.ip_address || '—'}</td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '1rem', justifyContent: 'center' }}>
                <button type="button" className="btn btn--ghost btn--sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  <span className="dir-flip">←</span> {t('common.previous')}
                </button>
                <span style={{ fontSize: '0.85rem', color: 'var(--color-muted)' }}>
                  {t('common.page')} {page} / {totalPages}
                </span>
                <button type="button" className="btn btn--ghost btn--sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                  {t('common.next')} <span className="dir-flip">→</span>
                </button>
              </div>
            )}

            <p style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--color-muted)' }}>
              {count} {count > 1 ? t('common.resultsPlural') : t('common.results')}
            </p>
          </>
        )}
      </GlassCard>
    </div>
  );
}
