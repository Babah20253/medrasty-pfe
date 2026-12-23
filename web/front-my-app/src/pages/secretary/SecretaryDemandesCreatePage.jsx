import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSecretary } from '../../context/SecretaryContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import GlassCard from '../../components/GlassCard';

/* ——————————————————————————————————————————————
   Formulaire école : changement de classe
—————————————————————————————————————————————— */
function EcoleForm({ school, sections, students, formOptions, createClassChangeRequest, navigate, addToast, t }) {
  const [form, setForm] = useState({
    cycle: '', level_id: '', class_id: '', student_id: '',
    to_class_id: '', studentSearch: '',
  });
  const [saving, setSaving] = useState(false);
  const set = (f, v) => setForm((p) => ({ ...p, [f]: v }));

  const filteredLevels = useMemo(() => {
    const levels = formOptions.levels || [];
    if (!form.cycle) return levels;
    return levels.filter((l) => String(l.cycle ?? l.cycle_id) === String(form.cycle));
  }, [formOptions.levels, form.cycle]);

  const filteredSections = useMemo(() => {
    if (!form.level_id) return sections;
    return sections.filter((s) => String(s.level_id) === String(form.level_id));
  }, [sections, form.level_id]);

  const filteredStudents = useMemo(() => {
    let list = form.class_id ? students.filter((s) => String(s.section_id) === String(form.class_id)) : students;
    const q = form.studentSearch.trim().toLowerCase();
    if (q) list = list.filter((s) => s.full_name.toLowerCase().includes(q));
    return list;
  }, [students, form.class_id, form.studentSearch]);

  const selectedStudent = useMemo(() => students.find((s) => String(s.id) === String(form.student_id)), [students, form.student_id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.student_id) { addToast(t('secretary.demandesCreatePage.chooseStudentError'), 'error'); return; }
    if (!form.to_class_id) { addToast(t('secretary.demandesCreatePage.chooseNewClassError'), 'error'); return; }
    setSaving(true);
    try {
      await createClassChangeRequest({
        student_id: form.student_id,
        from_class_id: selectedStudent?.section_id,
        to_class_id: form.to_class_id,
      });
      addToast(t('secretary.demandesCreatePage.created'));
      navigate('/secretary/demandes');
    } catch (err) {
      addToast(err?.message || t('secretary.demandesCreatePage.createError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const chooseOpt = t('secretary.demandesCreatePage.chooseOption');

  return (
    <form className="form-grid" onSubmit={handleSubmit}>
      <label className="field">
        <span>{t('secretary.demandesCreatePage.cycle')}</span>
        <select value={form.cycle} onChange={(e) => { set('cycle', e.target.value); set('level_id', ''); set('class_id', ''); set('student_id', ''); }}>
          <option value="">{chooseOpt}</option>
          {(formOptions.cycles || []).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
        </select>
      </label>
      <label className="field">
        <span>{t('secretary.demandesCreatePage.level')}</span>
        <select value={form.level_id} onChange={(e) => { set('level_id', e.target.value); set('class_id', ''); set('student_id', ''); }}>
          <option value="">{chooseOpt}</option>
          {filteredLevels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </label>
      <label className="field">
        <span>{t('secretary.demandesCreatePage.currentClass')}</span>
        <select value={form.class_id} onChange={(e) => { set('class_id', e.target.value); set('student_id', ''); }}>
          <option value="">{chooseOpt}</option>
          {filteredSections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label className="field">
        <span>{t('secretary.demandesCreatePage.searchStudent')}</span>
        <input value={form.studentSearch} onChange={(e) => set('studentSearch', e.target.value)} placeholder={t('secretary.demandesCreatePage.searchPlaceholder')} />
      </label>
      <label className="field">
        <span>{t('secretary.demandesCreatePage.chooseStudent')}</span>
        <select value={form.student_id} onChange={(e) => set('student_id', e.target.value)}>
          <option value="">{chooseOpt}</option>
          {filteredStudents.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
        </select>
      </label>
      <label className="field">
        <span>{t('secretary.demandesCreatePage.newClass')}</span>
        <select value={form.to_class_id} onChange={(e) => set('to_class_id', e.target.value)}>
          <option value="">{chooseOpt}</option>
          {sections.filter((s) => String(s.id) !== String(form.class_id)).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <div className="form-actions" style={{ gridColumn: '1 / -1' }}>
        <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? t('common.saving') : t('secretary.demandesCreatePage.createBtn')}</button>
        <button type="button" className="btn btn--ghost" onClick={() => navigate('/secretary/demandes')} disabled={saving}>{t('common.cancel')}</button>
      </div>
    </form>
  );
}

/* ——————————————————————————————————————————————
   Formulaire université : changement de spécialité
—————————————————————————————————————————————— */
function UniversiteForm({ students, formOptions, createSpecialtyChangeRequest, navigate, addToast, t }) {
  const [form, setForm] = useState({
    student_id: '', studentSearch: '',
    to_specialty_id: '',
  });
  const [saving, setSaving] = useState(false);
  const set = (f, v) => setForm((p) => ({ ...p, [f]: v }));

  const filteredStudents = useMemo(() => {
    const q = form.studentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) => s.full_name.toLowerCase().includes(q));
  }, [students, form.studentSearch]);

  const selectedStudent = useMemo(() => students.find((s) => String(s.id) === String(form.student_id)), [students, form.student_id]);

  const availableSpecialties = useMemo(() => {
    const all = formOptions.specialties || [];
    if (!selectedStudent?.specialty_id) return all;
    return all.filter((s) => s.id !== selectedStudent.specialty_id);
  }, [formOptions.specialties, selectedStudent]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.student_id) { addToast(t('secretary.demandesCreatePage.chooseStudentUnivError'), 'error'); return; }
    if (!form.to_specialty_id) { addToast(t('secretary.demandesCreatePage.chooseNewSpecError'), 'error'); return; }
    if (!selectedStudent?.specialty_id) { addToast(t('secretary.demandesCreatePage.noCurrentSpec'), 'error'); return; }
    setSaving(true);
    try {
      await createSpecialtyChangeRequest({
        student_id: form.student_id,
        from_specialty_id: selectedStudent.specialty_id,
        to_specialty_id: form.to_specialty_id,
      });
      addToast(t('secretary.demandesCreatePage.created'));
      navigate('/secretary/demandes');
    } catch (err) {
      addToast(err?.message || t('secretary.demandesCreatePage.createError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const chooseOpt = t('secretary.demandesCreatePage.chooseOption');

  return (
    <form className="form-grid" onSubmit={handleSubmit}>
      <label className="field">
        <span>{t('secretary.demandesCreatePage.searchStudentUniv')}</span>
        <input value={form.studentSearch} onChange={(e) => set('studentSearch', e.target.value)} placeholder={t('secretary.demandesCreatePage.searchPlaceholder')} />
      </label>
      <label className="field">
        <span>{t('secretary.demandesCreatePage.chooseStudentUniv')}</span>
        <select value={form.student_id} onChange={(e) => set('student_id', e.target.value)}>
          <option value="">{chooseOpt}</option>
          {filteredStudents.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
        </select>
      </label>
      {selectedStudent?.specialty_name && (
        <div className="field" style={{ gridColumn: '1 / -1' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted, #6b7280)' }}>
            {t('secretary.demandesCreatePage.currentSpecialtyLabel')} <strong>{selectedStudent.specialty_name}</strong>
          </span>
        </div>
      )}
      <label className="field">
        <span>{t('secretary.demandesCreatePage.newSpecialty')}</span>
        <select value={form.to_specialty_id} onChange={(e) => set('to_specialty_id', e.target.value)}>
          <option value="">{chooseOpt}</option>
          {availableSpecialties.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <div className="form-actions" style={{ gridColumn: '1 / -1' }}>
        <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? t('common.saving') : t('secretary.demandesCreatePage.createBtn')}</button>
        <button type="button" className="btn btn--ghost" onClick={() => navigate('/secretary/demandes')} disabled={saving}>{t('common.cancel')}</button>
      </div>
    </form>
  );
}

/* ——————————————————————————————————————————————
   Page principale
—————————————————————————————————————————————— */
export default function SecretaryDemandesCreatePage() {
  const { school, sections, students, formOptions, createClassChangeRequest, createSpecialtyChangeRequest } = useSecretary();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const isUniversity = school?.type === 'university';

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('secretary.demandesCreatePage.title')}</h1>
          <p className="page-header__sub">{isUniversity ? t('secretary.demandesCreatePage.subtitleUniv') : t('secretary.demandesCreatePage.subtitleSchool')}</p>
        </div>
        <button type="button" className="btn btn--ghost" onClick={() => navigate('/secretary/demandes')}><span className="dir-flip">←</span> {t('common.back')}</button>
      </header>
      <GlassCard style={{ maxWidth: 560 }}>
        {isUniversity ? (
          <UniversiteForm
            students={students}
            formOptions={formOptions}
            createSpecialtyChangeRequest={createSpecialtyChangeRequest}
            navigate={navigate}
            addToast={addToast}
            t={t}
          />
        ) : (
          <EcoleForm
            school={school}
            sections={sections}
            students={students}
            formOptions={formOptions}
            createClassChangeRequest={createClassChangeRequest}
            navigate={navigate}
            addToast={addToast}
            t={t}
          />
        )}
      </GlassCard>
    </div>
  );
}
