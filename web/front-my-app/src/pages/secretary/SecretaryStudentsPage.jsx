import React, { useMemo, useState } from 'react';
import { useSecretary } from '../../context/SecretaryContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import ProfilePanel, { ProfileRow } from '../../components/secretary/ProfilePanel';
import { DeleteIconButton, EditIconButton } from '../../components/actions/RowActionButtons';

const EMPTY_ECOLE = {
  matricule: '',
  first_name: '',
  last_name: '',
  birth_date: '',
  gender: 'M',
  section_id: '',
  parent_ids: [],
  call_number: '',
  student_type: 'eleve_ecole',
};

const EMPTY_UNIV = {
  matricule: '',
  first_name: '',
  last_name: '',
  birth_date: '',
  gender: 'M',
  section_id: '',
  specialty_id: '',
  parent_ids: [],
  call_number: '',
  student_type: 'etudiant_universite',
};

export default function SecretaryStudentsPage() {
  const {
    school, students, sections, parents,
    globalSearch, academicYear,
    addStudent, updateStudent, deleteStudent,
    createClassChangeRequest,
    classChangeRequests,
  } = useSecretary();
  const { addToast } = useToast();
  const { t } = useLanguage();

  const isUniversity = school?.type === 'university';
  const entityLabel = isUniversity ? t('secretary.studentsPage.newStudent') : t('secretary.studentsPage.newEleve');

  const EMPTY = isUniversity ? EMPTY_UNIV : EMPTY_ECOLE;

  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [sectionFilter, setSectionFilter] = useState('all');

  const [changeForm, setChangeForm] = useState({ student: '', from_class: '', to_class: '', reason: '' });
  const [showChangeForm, setShowChangeForm] = useState(false);

  const q = globalSearch.trim().toLowerCase();

  const rows = useMemo(() => {
    return students.filter((s) => {
      if (sectionFilter !== 'all' && s.section_id !== Number(sectionFilter)) return false;
      if (!q) return true;
      const sec = (sections || []).find((x) => x.id === s.section_id)?.name || '';
      const hay = `${s.matricule} ${s.full_name} ${s.first_name} ${s.last_name} ${sec}`.toLowerCase();
      return hay.includes(q);
    });
  }, [students, sections, sectionFilter, q]);

  const selected = students.find((s) => s.id === selectedId);

  const sectionName = (id) => (sections || []).find((s) => s.id === id)?.name || '—';

  const parentName = (ids) =>
    (ids || [])
      .map((pid) => {
        const p = parents.find((x) => x.id === pid);
        return p ? (p.full_name || `${p.first_name || ''} ${p.last_name || ''}`.trim()) : null;
      })
      .filter(Boolean)
      .join(', ') || '—';

  const reset = () => {
    setForm({ ...EMPTY, section_id: (sections || [])[0]?.id || '' });
    setEditId(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    const fullName = `${form.first_name || ''} ${form.last_name || ''}`.trim();
    if (!fullName || !form.section_id) {
      addToast(isUniversity ? t('secretary.studentsPage.errorNameGroup') : t('secretary.studentsPage.errorNameClass'), 'error');
      return;
    }
    try {
      const payload = {
        ...form,
        full_name: fullName,
        academic_year: academicYear?.id,
      };
      if (editId) {
        await updateStudent(editId, payload);
        addToast(isUniversity ? t('secretary.studentsPage.updated') : t('secretary.studentsPage.updatedSchool'));
        setEditId(null);
      } else {
        await addStudent(payload);
        addToast(isUniversity ? t('secretary.studentsPage.enrolled') : t('secretary.studentsPage.enrolledSchool'));
      }
      reset();
    } catch (err) {
      addToast(err.message || t('secretary.studentsPage.errorEnrollment'), 'error');
    }
  };

  const submitChangeRequest = async (e) => {
    e.preventDefault();
    if (!changeForm.student || !changeForm.from_class || !changeForm.to_class) {
      addToast(t('secretary.studentsPage.errorNameClass'), 'error');
      return;
    }
    try {
      await createClassChangeRequest({
        student: changeForm.student,
        from_class: changeForm.from_class,
        to_class: changeForm.to_class,
        reason: changeForm.reason,
      });
      addToast(t('secretary.studentsPage.changeRequestSent'));
      setChangeForm({ student: '', from_class: '', to_class: '', reason: '' });
      setShowChangeForm(false);
    } catch (err) {
      addToast(err.message || t('secretary.studentsPage.changeRequestError'), 'error');
    }
  };

  const columns = useMemo(() => [
    { key: 'matricule', label: t('common.matricule'), render: (r) => r.matricule || '—' },
    {
      key: 'name',
      label: isUniversity ? t('secretary.studentsPage.newStudent') : t('secretary.studentsPage.newEleve'),
      render: (r) => r.full_name || `${r.first_name} ${r.last_name}`.trim(),
    },
    { key: 'section', label: isUniversity ? t('secretary.studentsPage.profileGroup') : t('secretary.studentsPage.profileClass'), render: (r) => sectionName(r.section_id) },
    {
      key: 'status',
      label: t('common.status'),
      render: (r) => (
        <span className={`status-pill ${r.is_active ? 'status-pill--active' : 'status-pill--inactive'}`}>
          {r.status === 'active' ? t('secretary.studentsPage.statusActive') : r.status === 'transferred' ? t('secretary.studentsPage.statusTransferred') : r.status === 'graduated' ? t('secretary.studentsPage.statusGraduated') : r.status}
        </span>
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (r) => (
        <div className="table-actions">
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => setSelectedId(r.id)}>
            {t('secretary.studentsPage.profile')}
          </button>
          <EditIconButton
            onClick={() => {
              setEditId(r.id);
              setForm({
                matricule: r.matricule || '',
                first_name: r.first_name || '',
                last_name: r.last_name || '',
                birth_date: r.birth_date || '',
                gender: r.gender || 'M',
                section_id: r.section_id || '',
                specialty_id: r.specialty_id || '',
                parent_ids: [...(r.parent_ids || [])],
                call_number: r.call_number || '',
                student_type: r.student_type || (isUniversity ? 'etudiant_universite' : 'eleve_ecole'),
              });
            }}
          />
          <DeleteIconButton onClick={() => setDeleteId(r.id)} />
        </div>
      ),
    },
  ], [t, isUniversity, sectionName]);

  const pendingRequests = (classChangeRequests || []).filter((r) => r.status === 'pending');

  return (
    <div className="page">
      <header className="page-header">
        <h1>{isUniversity ? t('secretary.studentsPage.title') : t('secretary.studentsPage.titleSchool')}</h1>
        <p className="page-header__sub">
          {isUniversity ? t('secretary.studentsPage.subtitle') : t('secretary.studentsPage.subtitleSchool')}
        </p>
      </header>

      <div className="registry-layout">
        <div className="registry-layout__main">
          {/* Formulaire inscription */}
          <GlassCard className="form-card">
            <h2>{editId ? t('secretary.studentsPage.editRecord') : (isUniversity ? t('secretary.studentsPage.newStudent') : t('secretary.studentsPage.newEleve'))}</h2>
            <form className="form-grid" onSubmit={submit}>
              <label className="field">
                <span>{t('secretary.studentsPage.firstName')}</span>
                <input
                  value={form.first_name}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                />
              </label>
              <label className="field">
                <span>{t('secretary.studentsPage.lastName')}</span>
                <input
                  value={form.last_name}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                />
              </label>
              <label className="field">
                <span>{t('secretary.studentsPage.registrationNumber')}</span>
                <input
                  value={form.matricule}
                  onChange={(e) => setForm({ ...form, matricule: e.target.value })}
                />
              </label>
              <label className="field">
                <span>{isUniversity ? t('secretary.studentsPage.groupClass') : t('secretary.studentsPage.classLabel')}</span>
                <select
                  value={form.section_id}
                  onChange={(e) => setForm({ ...form, section_id: e.target.value })}
                >
                  <option value="">{t('secretary.studentsPage.chooseOption')}</option>
                  {(sections || []).map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </label>
              {isUniversity && (
                <label className="field">
                  <span>{t('secretary.studentsPage.specialtyId')}</span>
                  <input
                    type="number"
                    placeholder={t('secretary.studentsPage.specialtyIdPlaceholder')}
                    value={form.specialty_id}
                    onChange={(e) => setForm({ ...form, specialty_id: e.target.value })}
                  />
                </label>
              )}
              <label className="field">
                <span>{t('secretary.studentsPage.parentTutor')}</span>
                <select
                  value={form.parent_ids?.[0] || ''}
                  onChange={(e) => setForm({ ...form, parent_ids: e.target.value ? [Number(e.target.value)] : [] })}
                >
                  <option value="">{t('secretary.studentsPage.noParent')}</option>
                  {parents.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.full_name || `${p.first_name} ${p.last_name}`.trim()} — {p.phone}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>{t('secretary.studentsPage.birthDate')}</span>
                <input
                  type="date"
                  value={form.birth_date}
                  onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
                />
              </label>
              <label className="field">
                <span>{t('secretary.studentsPage.gender')}</span>
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                >
                  <option value="M">{t('secretary.studentsPage.male')}</option>
                  <option value="F">{t('secretary.studentsPage.female')}</option>
                </select>
              </label>
              <label className="field">
                <span>{t('secretary.studentsPage.callNumber')}</span>
                <input
                  type="number"
                  value={form.call_number}
                  onChange={(e) => setForm({ ...form, call_number: e.target.value })}
                />
              </label>
              <div className="form-actions" style={{ gridColumn: '1/-1' }}>
                <button type="submit" className="btn btn--primary">
                  {editId ? t('secretary.studentsPage.saveBtn') : t('secretary.studentsPage.enrollBtn')}
                </button>
                {editId && (
                  <button type="button" className="btn btn--ghost" onClick={reset}>
                    {t('common.cancel')}
                  </button>
                )}
              </div>
            </form>
          </GlassCard>

          {/* Formulaire changement de classe */}
          <GlassCard style={{ marginTop: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 className="card-title">
                {isUniversity ? t('secretary.studentsPage.changeRequestTitle') : t('secretary.studentsPage.changeRequestTitleSchool')}
                {pendingRequests.length > 0 && (
                  <span className="badge badge--warning" style={{ marginInlineStart: '0.5rem' }}>
                    {pendingRequests.length} {t('secretary.studentsPage.pending')}
                  </span>
                )}
              </h3>
              <button
                type="button"
                className="btn btn--sm btn--primary"
                onClick={() => setShowChangeForm((v) => !v)}
              >
                {showChangeForm ? t('secretary.studentsPage.closeForm') : t('secretary.studentsPage.newRequest')}
              </button>
            </div>

            {showChangeForm && (
              <form className="form-grid" onSubmit={submitChangeRequest} style={{ marginTop: '1rem' }}>
                <label className="field">
                  <span>{isUniversity ? t('secretary.studentsPage.newStudent') : t('secretary.studentsPage.newEleve')}</span>
                  <select
                    value={changeForm.student}
                    onChange={(e) => {
                      const st = students.find((s) => s.id === Number(e.target.value));
                      setChangeForm({ ...changeForm, student: e.target.value, from_class: st?.section_id || '' });
                    }}
                  >
                    <option value="">{isUniversity ? `-- ${t('secretary.studentsPage.chooseStudent')} --` : `-- ${t('secretary.studentsPage.chooseEleve')} --`}</option>
                    {students.filter((s) => s.is_active).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.full_name || `${s.first_name} ${s.last_name}`.trim()} — {sectionName(s.section_id)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>{t('secretary.studentsPage.currentClass')}</span>
                  <select
                    value={changeForm.from_class}
                    onChange={(e) => setChangeForm({ ...changeForm, from_class: e.target.value })}
                  >
                    <option value="">{t('secretary.studentsPage.chooseOption')}</option>
                    {(sections || []).map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>{t('secretary.studentsPage.newClass')}</span>
                  <select
                    value={changeForm.to_class}
                    onChange={(e) => setChangeForm({ ...changeForm, to_class: e.target.value })}
                  >
                    <option value="">{t('secretary.studentsPage.chooseOption')}</option>
                    {(sections || []).map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </label>
                <label className="field field--full">
                  <span>{t('secretary.studentsPage.reason')}</span>
                  <textarea
                    rows={2}
                    value={changeForm.reason}
                    onChange={(e) => setChangeForm({ ...changeForm, reason: e.target.value })}
                  />
                </label>
                <div className="form-actions" style={{ gridColumn: '1/-1' }}>
                  <button type="submit" className="btn btn--primary">{t('secretary.studentsPage.submitRequest')}</button>
                  <button type="button" className="btn btn--ghost" onClick={() => setShowChangeForm(false)}>{t('common.cancel')}</button>
                </div>
              </form>
            )}

            {pendingRequests.length > 0 && (
              <ul className="news-list" style={{ marginTop: '1rem' }}>
                {pendingRequests.slice(0, 5).map((r) => (
                  <li key={r.id}>
                    <strong>{r.student_name || `#${r.student_id}`}</strong>
                    <span>{r.from_class_name || '?'} <span className="dir-flip">→</span> {r.to_class_name || '?'}</span>
                    <span className="badge badge--warning">{t('secretary.studentsPage.pendingDirector')}</span>
                  </li>
                ))}
              </ul>
            )}
          </GlassCard>

          {/* Filtres & tableau */}
          <div className="filter-chips" style={{ marginTop: '1rem' }}>
            <button
              type="button"
              className={`chip ${sectionFilter === 'all' ? 'chip--active' : ''}`}
              onClick={() => setSectionFilter('all')}
            >
              {t('common.all')}
            </button>
            {(sections || []).map((s) => (
              <button
                key={s.id}
                type="button"
                className={`chip ${sectionFilter === String(s.id) ? 'chip--active' : ''}`}
                onClick={() => setSectionFilter(String(s.id))}
              >
                {s.name}
              </button>
            ))}
          </div>

          <DataTable
            columns={columns}
            rows={rows}
            emptyMessage={isUniversity ? t('secretary.studentsPage.notFound') : t('secretary.studentsPage.notFoundSchool')}
          />
        </div>

        {selected && (
          <ProfilePanel
            title={`${t('secretary.studentsPage.profile')} — ${selected.full_name || `${selected.first_name} ${selected.last_name}`.trim()}`}
            onClose={() => setSelectedId(null)}
          >
            <ProfileRow label={t('common.matricule')} value={selected.matricule || '—'} />
            <ProfileRow label={isUniversity ? t('secretary.studentsPage.profileGroup') : t('secretary.studentsPage.profileClass')} value={sectionName(selected.section_id)} />
            <ProfileRow label={t('common.birthDate')} value={selected.birth_date || '—'} />
            <ProfileRow label={t('common.gender')} value={selected.gender === 'M' ? t('secretary.studentsPage.male') : t('secretary.studentsPage.female')} />
            <ProfileRow label={t('common.status')} value={selected.status || 'active'} />
            <ProfileRow label={t('common.type')} value={selected.student_type === 'etudiant_universite' ? t('secretary.studentsPage.typeUniversity') : t('secretary.studentsPage.typeSchool')} />
            <ProfileRow label={t('secretary.studentsPage.profileCallNumber')} value={selected.call_number || '—'} />
            <ProfileRow label={t('secretary.studentsPage.profileParents')} value={parentName(selected.parent_ids)} />
          </ProfilePanel>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title={t('secretary.studentsPage.deactivateTitle')}
        message={isUniversity ? t('secretary.studentsPage.deactivateMsg') : t('secretary.studentsPage.deactivateMsgSchool')}
        onConfirm={async () => {
          try {
            await deleteStudent(deleteId);
            if (selectedId === deleteId) setSelectedId(null);
            addToast(t('secretary.studentsPage.deactivated'));
          } catch (err) {
            addToast(err.message || t('common.error'), 'error');
          }
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
