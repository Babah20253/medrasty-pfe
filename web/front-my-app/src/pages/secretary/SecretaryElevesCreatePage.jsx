import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSecretary } from '../../context/SecretaryContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiGet } from '../../utils/api';
import GlassCard from '../../components/GlassCard';
import TeacherSearchInput from '../../components/secretary/TeacherSearchInput';


const CYCLE_KEYWORDS = {
  primary:     ['primaire', 'primary', 'fondamental'],
  college:     ['collège', 'college', 'moyen'],
  high_school: ['lycée', 'lycee', 'secondaire', 'high'],
};
function findCycleId(cycles, schoolCycle) {
  if (!schoolCycle || !cycles.length) return '';
  const keywords = CYCLE_KEYWORDS[schoolCycle] || [schoolCycle];
  const found = cycles.find((c) => keywords.some((kw) => (c.name || '').toLowerCase().includes(kw)));
  return found?.id ? String(found.id) : '';
}

export default function SecretaryElevesCreatePage() {
  const { addStudent, sections, parents, formOptions, school, academicYear, findParentByPhone, secretaryScope } = useSecretary();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const isUniversity = school?.type === 'university';
  const isSpecialized = secretaryScope && !secretaryScope.is_general;

  const [form, setForm] = useState({
    full_name: '', gender: 'M', birth_date: '', nni: '',
    cycle: '', level_id: '', department: '', specialty_id: '', section_id: '',
    matricule: '', student_phone: '', student_password: '',
    parent_id: '', parent_name: '', parent_phone: '', parent_password: '',
  });
  const [parentMode, setParentMode] = useState('search'); // 'search' | 'new'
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

  const [schoolCycles,   setSchoolCycles]   = useState([]);
  const [schoolLevels,   setSchoolLevels]   = useState([]);
  const [schoolClasses,  setSchoolClasses]  = useState([]);

  useEffect(() => {
    if (isUniversity) return;
    apiGet('/api/academics/students/form-options/').then((data) => {
      const cycles = data?.cycles || [];
      setSchoolCycles(cycles);
      if (isSpecialized && secretaryScope.school_cycle) {
        const cycleId = findCycleId(cycles, secretaryScope.school_cycle);
        if (cycleId) setForm((p) => ({ ...p, cycle: cycleId, level_id: '' }));
      }
    }).catch(() => {});
  }, [isUniversity]);

  /* ——— Pré-remplir département/spécialité pour université spécialisée ——— */
  useEffect(() => {
    if (!isSpecialized || !isUniversity) return;
    setForm((p) => ({
      ...p,
      department:   secretaryScope.department_id ? String(secretaryScope.department_id) : p.department,
      specialty_id: secretaryScope.specialty_id  ? String(secretaryScope.specialty_id)  : p.specialty_id,
    }));
  }, [isSpecialized, isUniversity, secretaryScope]);

  useEffect(() => {
    if (isUniversity || !form.cycle) { setSchoolLevels([]); setSchoolClasses([]); return; }
    apiGet(`/api/academics/students/form-options/?cycle_id=${form.cycle}`).then((data) => {
      setSchoolLevels(data?.cycle_levels || []);
      setSchoolClasses([]);
    }).catch(() => {});
  }, [form.cycle, isUniversity]);

  useEffect(() => {
    if (isUniversity || !form.cycle || !form.level_id) { setSchoolClasses([]); return; }
    apiGet(`/api/academics/students/form-options/?cycle_id=${form.cycle}&cycle_level_id=${form.level_id}`).then((data) => {
      setSchoolClasses(data?.classes || []);
    }).catch(() => {});
  }, [form.cycle, form.level_id, isUniversity]);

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


  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim()) { addToast(t('secretary.elevesCreatePage.nameRequired'), 'error'); return; }
    if (!form.section_id) { addToast(t('secretary.elevesCreatePage.classRequired'), 'error'); return; }
    if (isUniversity) {
      if (!form.student_phone || !form.student_password) { addToast(t('secretary.elevesCreatePage.phonePasswordRequired'), 'error'); return; }
    } else {
      if (parentMode === 'new' && (!form.parent_phone || !form.parent_password)) {
        addToast(t('secretary.elevesCreatePage.parentPhonePassRequired'), 'error'); return;
      }
    }
    setSaving(true);
    try {
      await addStudent({
        ...form,
        academic_year: academicYear?.id,
        parent_id: parentMode === 'search' ? form.parent_id : undefined,
        parent_name: parentMode === 'new' ? form.parent_name : undefined,
        parent_phone: parentMode === 'new' ? form.parent_phone : undefined,
        parent_password: parentMode === 'new' ? form.parent_password : undefined,
        profile_photo: photoFile || undefined,
      });
      addToast(isUniversity ? t('secretary.elevesCreatePage.successUniv') : t('secretary.elevesCreatePage.successSchool'));
      navigate('/secretary/eleves');
    } catch (err) {
      addToast(err?.message || t('secretary.elevesCreatePage.errorEnrollment'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const cycleOptions = isUniversity ? (formOptions.cycles || []) : schoolCycles;
  const chooseOpt = t('secretary.elevesCreatePage.chooseOption');

  return (
    <div className="page">
      <header className="page-header">
        <div><h1>{isUniversity ? t('secretary.elevesCreatePage.titleUniv') : t('secretary.elevesCreatePage.titleSchool')}</h1></div>
        <button type="button" className="btn btn--ghost" onClick={() => navigate('/secretary/eleves')}><span className="dir-flip">←</span> {t('common.back')}</button>
      </header>
      {isSpecialized && (
        <div style={{ marginBottom: '1rem', padding: '0.6rem 1rem', background: 'rgba(70,95,255,0.08)', border: '1px solid rgba(70,95,255,0.2)', borderRadius: '0.5rem', fontSize: '0.85rem', color: '#465fff' }}>
          Périmètre : <strong>{secretaryScope.scope_display}</strong>
        </div>
      )}
      <GlassCard style={{ maxWidth: 600 }}>
        <form className="form-grid" onSubmit={handleSubmit}>
          <h3 style={{ gridColumn: '1 / -1', margin: '0 0 0.5rem' }}>{t('secretary.elevesCreatePage.sectionPersonal')}</h3>

          <label className="field">
            <span>{t('secretary.elevesCreatePage.fullName')}</span>
            <input value={form.full_name} onChange={(e) => set('full_name', e.target.value)} autoFocus />
          </label>
          <label className="field">
            <span>{t('secretary.elevesCreatePage.gender')}</span>
            <select value={form.gender} onChange={(e) => set('gender', e.target.value)}>
              <option value="M">{t('secretary.elevesCreatePage.male')}</option>
              <option value="F">{t('secretary.elevesCreatePage.female')}</option>
            </select>
          </label>
          <label className="field">
            <span>{t('secretary.elevesCreatePage.birthDate')}</span>
            <input type="date" value={form.birth_date} onChange={(e) => set('birth_date', e.target.value)} />
          </label>
          <label className="field">
            <span>{t('secretary.elevesCreatePage.nni')}</span>
            <input value={form.nni} onChange={(e) => set('nni', e.target.value)} maxLength={50} />
          </label>
          <label className="field" style={{ gridColumn: '1 / -1' }}>
            <span>{t('secretary.elevesCreatePage.profilePhoto')}</span>
            <input type="file" accept="image/*" onChange={handlePhotoChange} />
            {photoPreview && (
              <img src={photoPreview} alt="" style={{ marginTop: '0.5rem', width: 80, height: 80, objectFit: 'cover', borderRadius: '50%' }} />
            )}
          </label>

          <h3 style={{ gridColumn: '1 / -1', margin: '1rem 0 0.5rem' }}>{t('secretary.elevesCreatePage.sectionAffect')}</h3>

          {isUniversity && (
            <>
              <label className="field">
                <span>{t('secretary.elevesCreatePage.department')}</span>
                <select
                  value={form.department}
                  onChange={(e) => { set('department', e.target.value); set('specialty_id', ''); }}
                  disabled={isSpecialized && !!form.department}
                >
                  <option value="">{chooseOpt}</option>
                  {(formOptions.departments || [])
                    .filter((d) => !isSpecialized || !secretaryScope.department_id || String(d.id) === String(secretaryScope.department_id))
                    .map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>{t('secretary.elevesCreatePage.specialty')}</span>
                <select
                  value={form.specialty_id}
                  onChange={(e) => set('specialty_id', e.target.value)}
                  disabled={isSpecialized && !!form.specialty_id}
                >
                  <option value="">{chooseOpt}</option>
                  {filteredSpecialties
                    .filter((s) => !isSpecialized || !secretaryScope.specialty_id || String(s.id) === String(secretaryScope.specialty_id))
                    .map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
            </>
          )}

          <label className="field">
            <span>{t('secretary.elevesCreatePage.cycle')}</span>
            <select
              value={form.cycle}
              onChange={(e) => { set('cycle', e.target.value); set('level_id', ''); set('section_id', ''); }}
              disabled={isSpecialized && !isUniversity && !!form.cycle}
            >
              <option value="">{chooseOpt}</option>
              {cycleOptions
                .filter((c) => !isSpecialized || !secretaryScope.school_cycle || String(c.id) === findCycleId(cycleOptions, secretaryScope.school_cycle) || String(c.id) === form.cycle)
                .map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
            </select>
          </label>

          <label className="field">
            <span>{t('secretary.elevesCreatePage.level')}</span>
            <select value={form.level_id} onChange={(e) => { set('level_id', e.target.value); set('section_id', ''); }}>
              <option value="">{chooseOpt}</option>
              {filteredLevels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>{t('secretary.elevesCreatePage.classReq')}</span>
            <select value={form.section_id} onChange={(e) => set('section_id', e.target.value)}>
              <option value="">{chooseOpt}</option>
              {filteredSections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>

          {isUniversity && (
            <>
              <h3 style={{ gridColumn: '1 / -1', margin: '1rem 0 0.5rem' }}>{t('secretary.elevesCreatePage.sectionStudentAccount')}</h3>
              <label className="field">
                <span>{t('secretary.elevesCreatePage.matricule')}</span>
                <input value={form.matricule} onChange={(e) => set('matricule', e.target.value)} placeholder={t('secretary.elevesCreatePage.matriculePlaceholder')} />
              </label>
              <label className="field">
                <span>{t('secretary.elevesCreatePage.phone')}</span>
                <input type="tel" value={form.student_phone} onChange={(e) => set('student_phone', e.target.value)} />
              </label>
              <label className="field">
                <span>{t('secretary.elevesCreatePage.password')}</span>
                <input type="password" value={form.student_password} onChange={(e) => set('student_password', e.target.value)} placeholder={t('secretary.elevesCreatePage.passwordPlaceholder')} />
              </label>
            </>
          )}

          {!isUniversity && (
            <>
              <h3 style={{ gridColumn: '1 / -1', margin: '1rem 0 0.5rem' }}>{t('secretary.elevesCreatePage.sectionParent')}</h3>
              <div className="filter-chips" style={{ gridColumn: '1 / -1', margin: '0 0 0.75rem' }}>
                <button type="button" className={`chip ${parentMode === 'search' ? 'chip--active' : ''}`} onClick={() => setParentMode('search')}>{t('secretary.elevesCreatePage.existingParent')}</button>
                <button type="button" className={`chip ${parentMode === 'new' ? 'chip--active' : ''}`} onClick={() => setParentMode('new')}>{t('secretary.elevesCreatePage.newParent')}</button>
              </div>

              {parentMode === 'search' && (
                <>
                  <label className="field" style={{ gridColumn: '1 / -1' }}>
                    <span>{t('secretary.elevesCreatePage.searchParent')}</span>
                    <TeacherSearchInput
                      teachers={parents}
                      value={form.parent_id}
                      onChange={handleParentSelect}
                      placeholder={t('secretary.elevesCreatePage.searchParentPlaceholder')}
                    />
                  </label>
                  {form.parent_id && (
                    <p style={{ gridColumn: '1 / -1', fontSize: '0.85rem', color: 'var(--color-success, #12b76a)' }}>
                      ✓ {t('secretary.elevesCreatePage.parentSelected')}
                    </p>
                  )}
                </>
              )}

              {parentMode === 'new' && (
                <>
                  <label className="field">
                    <span>{t('secretary.elevesCreatePage.parentName')}</span>
                    <input value={form.parent_name} onChange={(e) => set('parent_name', e.target.value)} />
                  </label>
                  <label className="field">
                    <span>{t('secretary.elevesCreatePage.parentPhone')}</span>
                    <input type="tel" value={form.parent_phone} onChange={(e) => set('parent_phone', e.target.value)} />
                  </label>
                  <label className="field">
                    <span>{t('secretary.elevesCreatePage.parentPassword')}</span>
                    <input type="password" value={form.parent_password} onChange={(e) => set('parent_password', e.target.value)} placeholder={t('secretary.elevesCreatePage.passwordPlaceholder')} />
                  </label>
                </>
              )}
            </>
          )}

          <div className="form-actions" style={{ gridColumn: '1 / -1', marginTop: '1rem' }}>
            <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? t('secretary.elevesCreatePage.enrolling') : t('secretary.elevesCreatePage.enrollBtn')}</button>
            <button type="button" className="btn btn--ghost" onClick={() => navigate('/secretary/eleves')} disabled={saving}>{t('common.cancel')}</button>
          </div>
        </form>
      </GlassCard>
    </div>
  );
}
