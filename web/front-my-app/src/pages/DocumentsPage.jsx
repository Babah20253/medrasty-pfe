import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

const BASE = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');

async function downloadExcel(url, filename) {
  const token = localStorage.getItem('medrasty_access');
  const res = await fetch(`${BASE}${url}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('download_error');
  const blob = await res.blob();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
}

function ExportCard({ icon, title, subtitle, endpoint, filename, description, t }) {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handle = async () => {
    setLoading(true);
    setError('');
    setDone(false);
    try {
      await downloadExcel(endpoint, filename);
      setDone(true);
      setTimeout(() => setDone(false), 3000);
    } catch (e) {
      setError(t('documents.downloadError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="doc3-card">
      {/* Top */}
      <div className="doc3-card__top">
        <div className="doc3-card__icon-wrap">{icon}</div>
        <div className="doc3-card__info">
          <h3 className="doc3-card__title">{title}</h3>
          <span className="doc3-card__subtitle">{subtitle}</span>
        </div>
        <div className="doc3-card__action">
          {error && <p className="doc3-card__error">{error}</p>}
          <button
            type="button"
            className={`dl2-btn ${loading ? 'dl2-btn--loading' : ''} ${done ? 'dl2-btn--done' : ''}`}
            onClick={handle}
            disabled={loading}
          >
            <span className="dl2-btn__text">
              {loading ? t('documents.downloading') : done ? t('documents.downloaded') : t('documents.download')}
            </span>
            <span className="dl2-btn__icon">
              {loading ? (
                <span className="doc3-btn__spinner" />
              ) : done ? (
                <svg viewBox="0 0 24 24" width={20} height={20} fill="currentColor" aria-hidden>
                  <polyline points="20 6 9 17 4 12" stroke="currentColor" strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                <svg viewBox="0 0 35 35" width={20} height={20} fill="#dedede" aria-hidden>
                  <path d="M17.5,22.131a1.249,1.249,0,0,1-1.25-1.25V2.187a1.25,1.25,0,0,1,2.5,0V20.881A1.25,1.25,0,0,1,17.5,22.131Z" />
                  <path d="M17.5,22.693a3.189,3.189,0,0,1-2.262-.936L8.487,15.006a1.249,1.249,0,0,1,1.767-1.767l6.751,6.751a.7.7,0,0,0,.99,0l6.751-6.751a1.25,1.25,0,0,1,1.768,1.767l-6.752,6.751A3.191,3.191,0,0,1,17.5,22.693Z" />
                  <path d="M31.436,34.063H3.564A3.318,3.318,0,0,1,.25,30.749V22.011a1.25,1.25,0,0,1,2.5,0v8.738a.815.815,0,0,0,.814.814H31.436a.815.815,0,0,0,.814-.814V22.011a1.25,1.25,0,1,1,2.5,0v8.738A3.318,3.318,0,0,1,31.436,34.063Z" />
                </svg>
              )}
            </span>
          </button>
        </div>
      </div>

      {/* Description */}
      <p className="doc3-card__desc">{description}</p>
    </div>
  );
}

export default function DocumentsPage() {
  const { t } = useLanguage();

  const EXPORTS = [
    {
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1d6f42" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
      ),
      title: t('documents.statsTitle'),
      subtitle: t('documents.statsFile'),
      endpoint: '/api/schools/statistics/export-excel/',
      filename: 'superadmin_statistiques.xlsx',
      description: t('documents.statsDesc'),
    },
  ];

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('documents.title')}</h1>
          <p className="page-header__sub">{t('documents.subtitle')}</p>
        </div>
      </header>

      <div className="doc3-grid">
        {EXPORTS.map((exp) => (
          <ExportCard key={exp.endpoint} {...exp} t={t} />
        ))}
      </div>
    </div>
  );
}
