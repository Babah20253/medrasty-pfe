import React, { useState } from 'react';
import { useSupervisor } from '../../context/SupervisorContext';
import { useToast } from '../../context/ToastContext';
import GlassCard from '../../components/GlassCard';

export default function SupervisorAnnouncementsPage() {
  const { receivedAnnouncements, sentAnnouncements, supervisedClasses, sendAnnouncement } =
    useSupervisor();
  const { addToast } = useToast();

  const [form, setForm] = useState({
    title: '',
    body: '',
    audience: 'parents',
    target_classes: [],
  });

  const audienceLabel = (value) => {
    if (value === 'parents') return 'Parents';
    if (value === 'teachers') return 'Enseignants';
    return value;
  };

  const toggleClass = (id) => {
    setForm((f) => {
      const ids = new Set(f.target_classes);
      if (ids.has(id)) ids.delete(id);
      else ids.add(id);
      return { ...f, target_classes: [...ids] };
    });
  };

  const submit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) return;
    sendAnnouncement(form);
    addToast('Annonce envoyée aux classes sélectionnées.');
    setForm({ title: '', body: '', audience: 'parents', target_classes: [] });
  };

  return (
    <div className="page">
      <header className="page-header">
        <h1>Communications</h1>
        <p className="page-header__sub">
          Circulaires reçues de la direction et alertes envoyées aux classes supervisées.
        </p>
      </header>

      <div className="two-col-layout">
        <div>
          <h2 className="card-title">Reçues</h2>
          <ul className="announcement-feed">
            {receivedAnnouncements.map((a) => (
              <li key={a.id}>
                <GlassCard className="announcement-card">
                  <div className="announcement-card__head">
                    <h3>{a.title}</h3>
                    {a.priority === 'high' && <span className="status-pill status-pill--overdue">Urgent</span>}
                  </div>
                  <p className="announcement-card__body">{a.body}</p>
                  <p className="text-muted">De : {a.from || 'Direction'}</p>
                  <time className="announcement-card__date">
                    {new Date(a.published_at).toLocaleString('fr-FR')}
                  </time>
                </GlassCard>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <GlassCard className="form-card">
            <h2>Envoyer une alerte</h2>
            <form onSubmit={submit}>
              <label className="field">
                <span>Titre</span>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </label>
              <label className="field">
                <span>Message</span>
                <textarea rows={4} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
              </label>
              <label className="field">
                <span>Destinataires</span>
                <select
                  value={form.audience}
                  onChange={(e) => setForm({ ...form, audience: e.target.value })}
                >
                  <option value="parents">Parents</option>
                  <option value="teachers">Enseignants</option>
                </select>
              </label>
              <div className="field">
                <span>Classes ciblées</span>
                <div className="parent-chips">
                  {supervisedClasses.map((c) => (
                    <label key={c.id} className="chip chip--selectable">
                      <input
                        type="checkbox"
                        checked={form.target_classes.includes(c.id)}
                        onChange={() => toggleClass(c.id)}
                      />
                      {c.name}
                    </label>
                  ))}
                </div>
              </div>
              <button type="submit" className="btn btn--primary">
                Envoyer
              </button>
            </form>
          </GlassCard>

          {sentAnnouncements.length > 0 && (
            <GlassCard style={{ marginTop: '1rem' }}>
              <h3 className="card-title">Messages envoyés</h3>
              <ul className="news-list">
                {sentAnnouncements.map((a) => (
                  <li key={a.id}>
                    <strong>{a.title}</strong>
                    <span className="badge badge--muted">{audienceLabel(a.audience)}</span>
                  </li>
                ))}
              </ul>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );
}
