import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSecretary } from '../../context/SecretaryContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiGet } from '../../utils/api';
import GlassCard from '../../components/GlassCard';
import TeacherSearchInput from '../../components/secretary/TeacherSearchInput';

const EMPTY_OPTS = {
  cycles: [], specialties: [], cycle_levels: [], periods: [],
  classes: [], modules: [], structured_subjects: [], subjects: [],
};

export default function SecretaryAffectationsCreatePage() {
  const { addAssignment, teachers, formOptions, school, academicYear, findTeacherByPhone } = useSecretary();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const isUniversity = school?.type === 'university';

  const [form, setForm] = useState({
    department: '', specialty: '', cycle: '', level_id: '', period_id: '', class_id: '',
    module_id: '', structured_subject_id: '',   /* université */
    subject_id: '',                              /* école */
    teacher_id: '',
  });
  const [opts, setOpts] = useState(EMPTY_OPTS);
  const [saving, setSaving] = useState(false);
  const set = (f, v) => setForm((p) => ({ ...p, [f]: v }));

  const fetchOpts = useCallback(async (params) => {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v != null)
    ).toString();
    const data = await apiGet(`/api/academics/teaching-assignments/form-options/${query ? `?${query}` : ''}`).catch(() => null);
    if (data) setOpts((prev) => ({ ...prev, ...data }));
  }, []);

  useEffect(() => { fetchOpts({}); }, [fetchOpts]);

  useEffect(() => {
    if (isUniversity || !form.cycle) return;
    setOpts((p) => ({ ...p, cycle_levels: [], subjects: [], classes: [] }));
    set('level_id', ''); set('subject_id', ''); set('class_id', '');
    fetchOpts({ cycle_id: form.cycle });
  }, [form.cycle, isUniversity]); // eslint-disable-line

  useEffect(() => {
    if (isUniversity || !form.level_id) return;
    setOpts((p) => ({ ...p, structured_subjects: [], classes: [] }));
    set('structured_subject_id', ''); set('class_id', '');
    fetchOpts({ cycle_id: form.cycle, cycle_level_id: form.level_id });
  }, [form.level_id, isUniversity]); // eslint-disable-line

  useEffect(() => {
    if (!isUniversity || !form.department) return;
    setOpts((p) => ({ ...p, specialties: [], cycles: [], cycle_levels: [], periods: [], classes: [], modules: [], structured_subjects: [] }));
    set('specialty', ''); set('cycle', ''); set('level_id', ''); set('period_id', ''); set('class_id', ''); set('module_id', ''); set('structured_subject_id', '');
    fetchOpts({ department_id: form.department });
  }, [form.department, isUniversity]); // eslint-disable-line

  useEffect(() => {
    if (!isUniversity || !form.specialty) return;
    setOpts((p) => ({ ...p, cycles: [], cycle_levels: [], periods: [], classes: [], modules: [], structured_subjects: [] }));
    set('cycle', ''); set('level_id', ''); set('period_id', ''); set('class_id', ''); set('module_id', ''); set('structured_subject_id', '');
    fetchOpts({ department_id: form.department, specialty_id: form.specialty });
  }, [form.specialty, isUniversity]); // eslint-disable-line

  useEffect(() => {
    if (!isUniversity || !form.cycle) return;
    setOpts((p) => ({ ...p, cycle_levels: [], periods: [], classes: [], modules: [], structured_subjects: [] }));
    set('level_id', ''); set('period_id', ''); set('class_id', ''); set('module_id', ''); set('structured_subject_id', '');
    fetchOpts({ department_id: form.department, specialty_id: form.specialty, cycle_id: form.cycle });
  }, [form.cycle, isUniversity]); // eslint-disable-line

  useEffect(() => {
    if (!isUniversity || !form.level_id) return;
    setOpts((p) => ({ ...p, periods: [], classes: [], modules: [], structured_subjects: [] }));
    set('period_id', ''); set('class_id', ''); set('module_id', ''); set('structured_subject_id', '');
    fetchOpts({ department_id: form.department, specialty_id: form.specialty, cycle_id: form.cycle, cycle_level_id: form.level_id });
  }, [form.level_id, isUniversity]); // eslint-disable-line

  useEffect(() => {
    if (!isUniversity || !form.period_id) return;
    setOpts((p) => ({ ...p, modules: [], structured_subjects: [] }));
    set('module_id', ''); set('structured_subject_id', '');
    fetchOpts({ department_id: form.department, specialty_id: form.specialty, cycle_id: form.cycle, cycle_level_id: form.level_id, period_id: form.period_id });
  }, [form.period_id, isUniversity]); // eslint-disable-line

  useEffect(() => {
    if (!isUniversity || !form.module_id) return;
    setOpts((p) => ({ ...p, structured_subjects: [] }));
    set('structured_subject_id', '');
    fetchOpts({ department_id: form.department, specialty_id: form.specialty, cycle_id: form.cycle, cycle_level_id: form.level_id, period_id: form.period_id, module_id: form.module_id });
  }, [form.module_id, isUniversity]); // eslint-disable-line

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.class_id)   { addToast(t('secretary.affectationsCreatePage.classRequired'), 'error'); return; }
    if (!form.teacher_id) { addToast(t('secretary.affectationsCreatePage.teacherRequired'), 'error'); return; }
    if (isUniversity && !form.structured_subject_id) { addToast(t('secretary.affectationsCreatePage.subjectRequired'), 'error'); return; }
    if (!isUniversity && !form.structured_subject_id) { addToast(t('secretary.affectationsCreatePage.subjectRequired'), 'error'); return; }
    setSaving(true);
    try {
      await addAssignment({ ...form, academic_year_id: academicYear?.id });
      addToast(t('secretary.affectationsCreatePage.created'));
      setForm((prev) => ({ ...prev, teacher_id: '' }));
    } catch (err) {
      addToast(err?.message || t('secretary.affectationsCreatePage.createError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const cycleOptions = (opts.cycles?.length ? opts.cycles : formOptions.cycles) || [];
  const chooseOpt = t('secretary.affectationsCreatePage.chooseOption');

  return (
    <div className="page">
      <header className="page-header">
        <div><h1>{t('secretary.affectationsCreatePage.title')}</h1></div>
        <button type="button" className="btn btn--ghost" onClick={() => navigate('/secretary/affectations')}><span className="dir-flip">←</span> {t('common.back')}</button>
      </header>

      <GlassCard style={{ maxWidth: 640 }}>
        <form className="form-grid" onSubmit={handleSubmit}>

          {/* ══════════ UNIVERSITÉ ══════════ */}
          {isUniversity && (
            <>
              <label className="field">
                <span>{t('secretary.affectationsCreatePage.department')}</span>
                <select value={form.department} onChange={(e) => set('department', e.target.value)}>
                  <option value="">{chooseOpt}</option>
                  {(formOptions.departments || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </label>

              <label className="field">
                <span>{t('secretary.affectationsCreatePage.specialty')}</span>
                <select value={form.specialty} onChange={(e) => set('specialty', e.target.value)}>
                  <option value="">{chooseOpt}</option>
                  {(opts.specialties || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>

              <label className="field">
                <span>{t('secretary.affectationsCreatePage.cycle')}</span>
                <select value={form.cycle} onChange={(e) => set('cycle', e.target.value)}>
                  <option value="">{chooseOpt}</option>
                  {(opts.cycles || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>

              <label className="field">
                <span>{t('secretary.affectationsCreatePage.level')}</span>
                <select value={form.level_id} onChange={(e) => set('level_id', e.target.value)}>
                  <option value="">{chooseOpt}</option>
                  {(opts.cycle_levels || []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </label>

              <label className="field">
                <span>{t('secretary.affectationsCreatePage.period')}</span>
                <select value={form.period_id} onChange={(e) => set('period_id', e.target.value)}>
                  <option value="">{chooseOpt}</option>
                  {(opts.periods || []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>

              <label className="field">
                <span>{t('secretary.affectationsCreatePage.classReq')}</span>
                <select value={form.class_id} onChange={(e) => set('class_id', e.target.value)}>
                  <option value="">{chooseOpt}</option>
                  {(opts.classes || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>

              <label className="field">
                <span>{t('secretary.affectationsCreatePage.module')}</span>
                <select value={form.module_id} onChange={(e) => set('module_id', e.target.value)}>
                  <option value="">{chooseOpt}</option>
                  {(opts.modules || []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </label>

              <label className="field">
                <span>{t('secretary.affectationsCreatePage.subject')}</span>
                <select value={form.structured_subject_id} onChange={(e) => set('structured_subject_id', e.target.value)}>
                  <option value="">{chooseOpt}</option>
                  {(opts.structured_subjects || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
            </>
          )}

          {/* ══════════ ÉCOLE ══════════ */}
          {!isUniversity && (
            <>
              <label className="field">
                <span>{t('secretary.affectationsCreatePage.cycle')}</span>
                <select value={form.cycle} onChange={(e) => set('cycle', e.target.value)}>
                  <option value="">{chooseOpt}</option>
                  {cycleOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>

              <label className="field">
                <span>{t('secretary.affectationsCreatePage.level')}</span>
                <select value={form.level_id} onChange={(e) => set('level_id', e.target.value)}>
                  <option value="">{chooseOpt}</option>
                  {(opts.cycle_levels || []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </label>

              <label className="field">
                <span>{t('secretary.affectationsCreatePage.classReq')}</span>
                <select value={form.class_id} onChange={(e) => set('class_id', e.target.value)}>
                  <option value="">{chooseOpt}</option>
                  {(opts.classes || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>

              <label className="field">
                <span>{t('secretary.affectationsCreatePage.subject')}</span>
                <select value={form.structured_subject_id} onChange={(e) => set('structured_subject_id', e.target.value)}>
                  <option value="">{chooseOpt}</option>
                  {(opts.structured_subjects || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
            </>
          )}

          {/* ══════════ PROFESSEUR (commun) ══════════ */}
          <label className="field" style={{ gridColumn: '1 / -1' }}>
            <span>{t('secretary.affectationsCreatePage.teacher')}</span>
            <TeacherSearchInput
              teachers={teachers}
              value={form.teacher_id}
              onChange={async (t) => {
                if (!t) { set('teacher_id', ''); return; }
                if (t.phone) {
                  try {
                    const profile = await findTeacherByPhone(t.phone);
                    if (profile?.id) { set('teacher_id', profile.id); return; }
                  } catch {}
                }
                set('teacher_id', t.id);
              }}
            />
          </label>

          <div className="form-actions" style={{ gridColumn: '1 / -1' }}>
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? t('secretary.affectationsCreatePage.creating') : t('secretary.affectationsCreatePage.createBtn')}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => navigate('/secretary/affectations')} disabled={saving}>
              {t('common.cancel')}
            </button>
          </div>

        </form>
      </GlassCard>
    </div>
  );
}
