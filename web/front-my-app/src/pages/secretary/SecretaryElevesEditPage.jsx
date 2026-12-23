import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSecretary } from '../../context/SecretaryContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiGet } from '../../utils/api';
import GlassCard from '../../components/GlassCard';
import TeacherSearchInput from '../../components/secretary/TeacherSearchInput';

export default function SecretaryElevesEditPage() {
  const { id } = useParams();
  const { students, sections, parents, formOptions, school, academicYear, updateStudent, findParentByPhone } = useSecretary();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const isUniversity = school?.type === 'university';
  const student = students.find((s) => String(s.id) === String(id));

  const [form, setForm] = useState({
    full_name: '', gender: 'M', birth_date: '', nni: '',
    cycle: '', level_id: '', department: '', specialty_id: '', section_id: '',
    matricule: '', student_phone: '',
    parent_id: '',
  });
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (f, v) => setForm((p) => ({ ...p, [f]: v }));

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const [schoolCycles,  setSchoolCycles]  = useState([]);
  const [schoolLevels,  setSchoolLevels]  = useState([]);
  const [schoolClasses, setSchoolClasses] = useState([]);

  useEffect(() => {
    if (isUniversity) return;
    apiGet('/api/academics/students/form-options/').then((data) => {
      setSchoolCycles(data?.cycles || []);
    }).catch(() => {});
  }, [isUniversity]);

  useEffect(() => {
    if (isUniversity || !form.cycle) { setSchoolLevels([]); return; }
    apiGet(`/api/academics/students/form-options/?cycle_id=${form.cycle}`).then((data) => {
      setSchoolLevels(data?.cycle_levels || []);
    }).catch(() => {});
  }, [form.cycle, isUniversity]);

  useEffect(() => {
    if (isUniversity || !form.cycle || !form.level_id) { setSchoolClasses([]); return; }
    apiGet(`/api/academics/students/form-options/?cycle_id=${form.cycle}&cycle_level_id=${form.level_id}`).then((data) => {
      setSchoolClasses(data?.classes || []);
    }).catch(() => {});
  }, [form.cycle, form.level_id, isUniversity]);

  useEffect(() => {
    if (!student) return;
    const currentSection = sections.find((s) => String(s.id) === String(student.section_id));
    setForm({
      full_name:    student.full_name    || '',
      gender:       student.gender       || 'M',
      birth_date:   student.birth_date   || '',
      nni:          student.nni          || '',
      section_id:   student.section_id   ? String(student.section_id) : '',
      matricule:    student.matricule    || '',
      student_phone: student.student_phone || '',
      department:   student.department_id ? String(student.department_id) : '',
      specialty_id: student.specialty_id  ? String(student.specialty_id)  : '',
      cycle:        currentSection?.cycle_id   ? String(currentSection.cycle_id)   : '',
      level_id:     currentSection?.level_id   ? String(currentSection.level_id)   : '',
      parent_id:    student.parent_ids?.[0]    ? String(student.parent_ids[0])      : '',
    });
    setPhotoPreview(student.profile_photo || null);
  }, [student?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const filteredLevels = useMemo(() => {
    if (!isUniversity) return schoolLevels;
    const cl = formOptions.cycleLevels || [];
    if (!form.cycle) return cl;
    return cl.filter((l) => String(l.cycle) === String(form.cycle));
  }, [isUniversity, schoolLevels, formOptions.cycleLevels, form.cycle]);

  const filteredSpecialties = useMemo(() => {
    if (!form.department) return formOptions.specialties || [];
    return (formOptions.specialties || []).filter((s) => String(s.department) === String(form.department));
  }, [formOptions.specialties, form.department]);

  const filteredSections = useMemo(() => {
    if (!isUniversity) return schoolClasses;
    if (!form.level_id) return sections;
    return sections.filter((s) => String(s.level_id) === String(form.level_id));
  }, [isUniversity, schoolClasses, sections, form.level_id]);

  const handleParentSelect = async (parent) => {
    if (!parent) { set('parent_id', ''); return; }
    if (parent.phone) {
      try {
        const verified = await findParentByPhone(parent.phone);
        if (verified?.id) { set('parent_id', verified.id); return; }
      } catch {}
    }
    set('parent_id', parent.id);
  };

  if (!student) {
    return (
      <div className="page">
        <p style={{ color: 'var(--danger,#f04438)' }}>{isUniversity ? t('secretary.elevesEditPage.notFoundUniv') : t('secretary.elevesEditPage.notFoundSchool')}</p>
        <button className="btn btn--ghost" onClick={() => navigate('/secretary/eleves')}><span className="dir-flip">←</span> {t('common.back')}</button>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim()) { addToast(t('secretary.elevesEditPage.nameRequired'), 'error'); return; }
    if (!form.section_id) { addToast(t('secretary.elevesEditPage.classRequired'), 'error'); return; }
    setSaving(true);
    try {
      await updateStudent(student.id, {
        full_name:     form.full_name.trim(),
        gender:        form.gender,
        birth_date:    form.birth_date || null,
        section_id:    form.section_id,
        matricule:     form.matricule,
        parent_id:     form.parent_id || undefined,
        nni:           form.nni || undefined,
        profile_photo: photoFile || undefined,
      });
      addToast(isUniversity ? t('secretary.elevesEditPage.savedUniv') : t('secretary.elevesEditPage.savedSchool'));
      navigate('/secretary/eleves');
    } catch (err) {
      addToast(err?.message || t('secretary.elevesEditPage.saveError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const cycleOptions = isUniversity ? (formOptions.cycles || []) : schoolCycles;
  const chooseOpt = t('secretary.elevesEditPage.chooseOption');

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{isUniversity ? t('secretary.elevesEditPage.titleUniv') : t('secretary.elevesEditPage.titleSchool')}</h1>
          <p className="page-header__sub">{student.full_name}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="button" className="btn btn--ghost" onClick={() => navigate(`/secretary/eleves/${student.id}/documents`)}>
            {t('secretary.elevesDocumentsPage.docsBtn')}
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => navigate('/secretary/eleves')}><span className="dir-flip">←</span> {t('common.back')}</button>
        </div>
      </header>

      <GlassCard style={{ maxWidth: 600 }}>
        <form className="form-grid" onSubmit={handleSubmit}>

          <h3 style={{ gridColumn: '1 / -1', margin: '0 0 0.5rem' }}>{t('secretary.elevesEditPage.sectionPersonal')}</h3>

          <label className="field">
            <span>{t('secretary.elevesEditPage.fullName')}</span>
            <input value={form.full_name} onChange={(e) => set('full_name', e.target.value)} autoFocus />
          </label>
          <label className="field">
            <span>{t('secretary.elevesEditPage.gender')}</span>
            <select value={form.gender} onChange={(e) => set('gender', e.target.value)}>
              <option value="M">{t('secretary.elevesEditPage.male')}</option>
              <option value="F">{t('secretary.elevesEditPage.female')}</option>
            </select>
          </label>
          <label className="field">
            <span>{t('secretary.elevesEditPage.birthDate')}</span>
            <input type="date" value={form.birth_date} onChange={(e) => set('birth_date', e.target.value)} />
          </label>
          <label className="field">
            <span>{t('secretary.elevesEditPage.nni')}</span>
            <input value={form.nni} onChange={(e) => set('nni', e.target.value)} maxLength={50} />
          </label>
          <label className="field" style={{ gridColumn: '1 / -1' }}>
            <span>{t('secretary.elevesEditPage.profilePhoto')}</span>
            <input type="file" accept="image/*" onChange={handlePhotoChange} />
            {photoPreview && (
              <img src={photoPreview} alt="" style={{ marginTop: '0.5rem', width: 80, height: 80, objectFit: 'cover', borderRadius: '50%' }} />
            )}
          </label>

          <h3 style={{ gridColumn: '1 / -1', margin: '1rem 0 0.5rem' }}>{t('secretary.elevesEditPage.sectionAffect')}</h3>

          {isUniversity && (
            <>
              <label className="field">
                <span>{t('secretary.elevesEditPage.department')}</span>
                <select value={form.department} onChange={(e) => { set('department', e.target.value); set('specialty_id', ''); }}>
                  <option value="">{chooseOpt}</option>
                  {(formOptions.departments || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>{t('secretary.elevesEditPage.specialty')}</span>
                <select value={form.specialty_id} onChange={(e) => set('specialty_id', e.target.value)}>
                  <option value="">{chooseOpt}</option>
                  {filteredSpecialties.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
            </>
          )}

          <label className="field">
            <span>{t('secretary.elevesEditPage.cycle')}</span>
            <select value={form.cycle} onChange={(e) => { set('cycle', e.target.value); set('level_id', ''); set('section_id', ''); }}>
              <option value="">{chooseOpt}</option>
              {cycleOptions.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>{t('secretary.elevesEditPage.level')}</span>
            <select value={form.level_id} onChange={(e) => { set('level_id', e.target.value); set('section_id', ''); }}>
              <option value="">{chooseOpt}</option>
              {filteredLevels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>

          <label className="field">
            <span>{t('secretary.elevesEditPage.classReq')}</span>
            <select value={form.section_id} onChange={(e) => set('section_id', e.target.value)}>
              <option value="">{chooseOpt}</option>
              {filteredSections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>

          {isUniversity && (
            <>
              <h3 style={{ gridColumn: '1 / -1', margin: '1rem 0 0.5rem' }}>{t('secretary.elevesEditPage.sectionStudentAccount')}</h3>
              <label className="field">
                <span>{t('secretary.elevesEditPage.matricule')}</span>
                <input value={form.matricule} onChange={(e) => set('matricule', e.target.value)} placeholder={t('secretary.elevesEditPage.matriculePlaceholder')} />
              </label>
            </>
          )}

          {!isUniversity && (
            <>
              <h3 style={{ gridColumn: '1 / -1', margin: '1rem 0 0.5rem' }}>{t('secretary.elevesEditPage.sectionParent')}</h3>
              <label className="field" style={{ gridColumn: '1 / -1' }}>
                <span>{t('secretary.elevesEditPage.searchParent')}</span>
                <TeacherSearchInput
                  teachers={parents}
                  value={form.parent_id}
                  onChange={handleParentSelect}
                  placeholder={t('secretary.elevesEditPage.searchParentPlaceholder')}
                />
              </label>
              {form.parent_id && (
                <p style={{ gridColumn: '1 / -1', fontSize: '0.85rem', color: 'var(--color-success, #12b76a)' }}>
                  ✓ {t('secretary.elevesEditPage.parentSelected')}
                </p>
              )}
            </>
          )}

          <div className="form-actions" style={{ gridColumn: '1 / -1', marginTop: '1rem' }}>
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? t('common.saving') : t('secretary.elevesEditPage.saveBtn')}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => navigate('/secretary/eleves')} disabled={saving}>
              {t('common.cancel')}
            </button>
          </div>

        </form>
      </GlassCard>
    </div>
  );
}
