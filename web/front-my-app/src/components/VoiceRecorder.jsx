import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

/* ── Icônes ── */
const IconMic  = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>;
const IconStop = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>;
const IconTrash= () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>;
const IconCheck= () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;

function fmtTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

/**
 * VoiceRecorder — enregistrement audio depuis le microphone.
 *
 * Props :
 *   onRecorded(file: File) — appelé quand l'utilisateur confirme l'enregistrement
 */
export default function VoiceRecorder({ onRecorded }) {
  const { t } = useLanguage();
  const [state, setState] = useState('idle'); // 'idle' | 'recording' | 'preview'
  const [duration, setDuration] = useState(0);
  const [audioUrl, setAudioUrl] = useState(null);
  const [audioFile, setAudioFile] = useState(null);
  const [error, setError] = useState('');

  const recorderRef  = useRef(null);
  const streamRef    = useRef(null);
  const chunksRef    = useRef([]);
  const timerRef     = useRef(null);

  /* Nettoyage à la destruction */
  useEffect(() => () => {
    clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    if (audioUrl) URL.revokeObjectURL(audioUrl);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const startRecording = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      // Préférer webm/opus, fallback sur ogg/opus puis audio/webm
      const mimeType = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/webm']
        .find((m) => MediaRecorder.isTypeSupported(m)) || '';

      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      recorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const ext  = (recorder.mimeType || '').includes('ogg') ? 'ogg' : 'webm';
        const file = new File([blob], `enregistrement.${ext}`, { type: blob.type });
        const url  = URL.createObjectURL(blob);
        setAudioUrl(url);
        setAudioFile(file);
        setState('preview');
      };

      recorder.start(250); // collecte toutes les 250 ms
      setState('recording');
      setDuration(0);

      timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000);
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        setError(t('ui.voice.denied'));
      } else {
        setError(t('ui.voice.unavailable'));
      }
    }
  };

  const stopRecording = () => {
    clearInterval(timerRef.current);
    recorderRef.current?.stop();
    streamRef.current?.getTracks().forEach((t) => t.stop());
  };

  const confirmRecording = () => {
    if (audioFile) onRecorded(audioFile);
    reset();
  };

  const reset = () => {
    clearInterval(timerRef.current);
    recorderRef.current = null;
    chunksRef.current   = [];
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setAudioFile(null);
    setDuration(0);
    setError('');
    setState('idle');
  };

  /* ── Rendu selon l'état ── */
  if (state === 'idle') {
    return (
      <div>
        <button
          type="button"
          onClick={startRecording}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.45rem',
            padding: '0.35rem 0.85rem', borderRadius: 999, cursor: 'pointer',
            border: '1.5px solid var(--border-color,rgba(0,0,0,0.15))',
            background: 'transparent', color: 'var(--text-primary)', fontSize: '0.83rem',
            transition: 'all 0.15s',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#e53e3e'; e.currentTarget.style.color = '#e53e3e'; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border-color,rgba(0,0,0,0.15))'; e.currentTarget.style.color = 'var(--text-primary)'; }}
        >
          <IconMic /> Enregistrer
        </button>
        {error && <p style={{ margin: '0.3rem 0 0', fontSize: '0.78rem', color: '#e53e3e' }}>{error}</p>}
      </div>
    );
  }

  if (state === 'recording') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
        {/* Indicateur pulsant */}
        <span style={{
          width: 10, height: 10, borderRadius: '50%', background: '#e53e3e',
          display: 'inline-block',
          animation: 'pulse-rec 1s ease-in-out infinite',
        }} />

        {/* Timer */}
        <span style={{ fontFamily: 'monospace', fontSize: '0.95rem', fontWeight: 600, color: '#e53e3e', minWidth: 48 }}>
          {fmtTime(duration)}
        </span>

        {/* Barres d'animation (faux waveform) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 3, height: 24 }}>
          {[0.6, 1, 0.7, 1, 0.5, 0.9, 0.6].map((h, i) => (
            <div key={i} style={{
              width: 3, borderRadius: 2, background: '#e53e3e', opacity: 0.75,
              height: `${h * 24}px`,
              animation: `wave-bar 0.8s ease-in-out ${i * 0.1}s infinite alternate`,
            }} />
          ))}
        </div>

        <button
          type="button"
          onClick={stopRecording}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
            padding: '0.3rem 0.75rem', borderRadius: 999, cursor: 'pointer',
            border: '1.5px solid #e53e3e', background: '#e53e3e', color: '#fff',
            fontSize: '0.82rem', fontWeight: 600,
          }}
        >
          <IconStop /> Arrêter
        </button>

        {/* CSS animations inline */}
        <style>{`
          @keyframes pulse-rec {
            0%, 100% { opacity: 1; transform: scale(1); }
            50% { opacity: 0.4; transform: scale(0.8); }
          }
          @keyframes wave-bar {
            from { transform: scaleY(0.4); }
            to   { transform: scaleY(1); }
          }
        `}</style>
      </div>
    );
  }

  /* state === 'preview' */
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap',
      padding: '0.6rem 0.85rem', borderRadius: 10,
      background: 'rgba(70,95,255,0.05)', border: '1.5px solid rgba(70,95,255,0.18)',
    }}>
      <IconMic />
      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
        Enregistrement — {fmtTime(duration)}
      </span>
      {/* Player natif */}
      <audio src={audioUrl} controls style={{ height: 32, flex: 1, minWidth: 160 }} />
      {/* Confirmer */}
      <button
        type="button"
        onClick={confirmRecording}
        title={t('ui.voice.use')}
        style={{
          width: 30, height: 30, borderRadius: '50%', border: 'none', cursor: 'pointer',
          background: '#12b76a', color: '#fff',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <IconCheck />
      </button>
      {/* Supprimer */}
      <button
        type="button"
        onClick={reset}
        title={t('ui.voice.delete')}
        style={{
          width: 30, height: 30, borderRadius: '50%', border: 'none', cursor: 'pointer',
          background: 'rgba(229,62,62,0.1)', color: '#e53e3e',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <IconTrash />
      </button>
    </div>
  );
}
