import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMedrasty } from '../../context/MedrastyContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import UniversitySelect from './UniversitySelect';
import GlassCard from '../../components/GlassCard';

const EMPTY_UNIV = {
  univ_id: '', dept_id: '', spec_id: '',
  cycle_id: '', level_id: '', period_id: '', module_id: '',
  name: '', coefficient: 1,
};

const EMPTY_SCHOOL = {
  cycle_id: '', level_id: '',
  name: '', coefficient: 1,
};

function StepRow({ label, value, done }) {
  return (
    <div className={`hier-step ${done ? 'hier-step--done' : ''}`}>
      <span className="hier-step__label">{label}</span>
      <span className="hier-step__value">{value || '—'}</span>
    </div>
  );
}

function DepSelect({ label, value, onChange, options, disabled, placeholder }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled || !options.length}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>{o.label || o.name}</option>
        ))}
      </select>
    </label>
  );
}

export default function MatieresManagePage() {
  const {
    institutions, departments, specialities,
    cycles, levels, periods, modules,
    addSubject,
  } = useMedrasty();
  const { addToast } = useToast();
  const { t } = useLanguage();

  const [mode, setMode] = useState('university');
  const [univ, setUniv] = useState(EMPTY_UNIV);
  const [school, setSchool] = useState(EMPTY_SCHOOL);
  const [loading, setLoading] = useState(false);

  const findInst  = (id) => institutions.find((i) => i.id === Number(id));
  const findDept  = (id) => departments.find((d) => d.id === Number(id));
  const findSpec  = (id) => specialities.find((s) => s.id === Number(id));
  const findCycle = (id) => cycles.find((c) => c.id === Number(id));
  const findLevel = (id) => levels.find((l) => l.id === Number(id));
  const findPer   = (id) => periods.find((p) => p.id === Number(id));
  const findMod   = (id) => modules.find((m) => m.id === Number(id));

  const univOptions   = useMemo(() => institutions.filter((i) => i.type === 'university'), [institutions]);
  const deptOptions   = useMemo(() => departments.filter((d) => d.institution_id === Number(univ.univ_id)), [departments, univ.univ_id]);
  const specOptions   = useMemo(() => specialities.filter((s) => s.department_id === Number(univ.dept_id)), [specialities, univ.dept_id]);
  const univCycles    = useMemo(() => cycles.filter((c) => c.institution_type === 'university'), [cycles]);
  const univLevels    = useMemo(() => levels.filter((l) => l.cycle_id === Number(univ.cycle_id)), [levels, univ.cycle_id]);
  const univPeriods   = useMemo(() => periods.filter((p) => p.level_id === Number(univ.level_id)), [periods, univ.level_id]);
  const moduleOptions = useMemo(() => modules.filter((m) =>
    m.institution_id === Number(univ.univ_id) &&
    (!univ.dept_id   || m.department_id === Number(univ.dept_id)) &&
    (!univ.spec_id   || m.speciality_id === Number(univ.spec_id)) &&
    (!univ.level_id  || m.level_id      === Number(univ.level_id)) &&
    (!univ.period_id || m.period_id     === Number(univ.period_id))
  ), [modules, univ]);

  const schoolCycles = useMemo(() => cycles.filter((c) => c.institution_type === 'school'), [cycles]);
  const schoolLevels = useMemo(() => levels.filter((l) => l.cycle_id === Number(school.cycle_id)), [levels, school.cycle_id]);

  const setU = (field, value, reset = []) => {
    setUniv((prev) => {
      const next = { ...prev, [field]: value };
      reset.forEach((f) => { next[f] = ''; });
      return next;
    });
  };
  const setS = (field, value, reset = []) => {
    setSchool((prev) => {
      const next = { ...prev, [field]: value };
      reset.forEach((f) => { next[f] = ''; });
      return next;
    });
  };

  const save = async () => {
    setLoading(true);
    try {
      if (mode === 'university') {
        if (!univ.univ_id || !univ.dept_id || !univ.spec_id || !univ.cycle_id || !univ.level_id || !univ.period_id || !univ.module_id || !univ.name.trim()) {
          addToast(t('createMatiere.errUnivFields')); return;
        }
        const selectedMod = findMod(univ.module_id);
        await addSubject({
          mode: 'university',
          university_id: Number(univ.univ_id),
          department_id: Number(univ.dept_id),
          specialty_id: Number(univ.spec_id),
          cycle_id: Number(univ.cycle_id),
          level_id: selectedMod?.level_id || Number(univ.level_id),
          period_id: selectedMod?.period_id || Number(univ.period_id),
          module_id: Number(univ.module_id),
          name: univ.name,
          coefficient: Number(univ.coefficient) || 1,
        });
        addToast(t('createMatiere.saved'));
        setUniv((prev) => ({ ...prev, name: '', coefficient: 1 }));
      } else {
        if (!school.cycle_id || !school.level_id || !school.name.trim()) {
          addToast(t('createMatiere.errSchoolFields')); return;
        }
        await addSubject({
          mode: 'school',
          cycle_id: Number(school.cycle_id),
          level_id: Number(school.level_id),
          period_id: null,
          module_id: null,
          name: school.name,
          coefficient: Number(school.coefficient) || 1,
        });
        addToast(t('createMatiere.saved'));
        setSchool((prev) => ({ ...prev, name: '', coefficient: 1 }));
      }
    } catch (err) {
      addToast(err.message || t('createMatiere.errSave'));
    } finally {
      setLoading(false);
    }
  };

  const sel = t('createMatiere.select');

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('createMatiere.title')}</h1>
          <p className="page-header__sub">{t('createMatiere.sub')}</p>
        </div>
        <Link to="/admin/matieres-liste" className="btn btn--ghost btn--sm">
          {t('createMatiere.seeAll')}
        </Link>
      </header>

      <div className="mode-tabs">
        <button
          type="button"
          className={`mode-tab ${mode === 'university' ? 'mode-tab--active' : ''}`}
          onClick={() => { setMode('university'); setUniv(EMPTY_UNIV); }}
        >
          {t('createMatiere.modeUniv')}
        </button>
        <button
          type="button"
          className={`mode-tab ${mode === 'school' ? 'mode-tab--active' : ''}`}
          onClick={() => { setMode('school'); setSchool(EMPTY_SCHOOL); }}
        >
          {t('createMatiere.modeSchool')}
        </button>
      </div>

      <GlassCard className="hier-form">
        <h2 className="hier-form__title">
          {mode === 'university' ? t('createMatiere.formTitleUniv') : t('createMatiere.formTitleSchool')}
        </h2>

        {mode === 'university' && (
          <>
            <div className="hier-breadcrumb">
              <StepRow label={t('createMatiere.breadUniv')}   value={findInst(univ.univ_id)?.name}   done={!!univ.univ_id} />
              <StepRow label={t('createMatiere.breadDept')}   value={findDept(univ.dept_id)?.name}   done={!!univ.dept_id} />
              <StepRow label={t('createMatiere.breadSpec')}   value={findSpec(univ.spec_id)?.name}   done={!!univ.spec_id} />
              <StepRow label={t('createMatiere.breadCycle')}  value={findCycle(univ.cycle_id)?.name} done={!!univ.cycle_id} />
              <StepRow label={t('createMatiere.breadLevel')}  value={findLevel(univ.level_id)?.name} done={!!univ.level_id} />
              <StepRow label={t('createMatiere.breadPeriod')} value={findPer(univ.period_id)?.name}  done={!!univ.period_id} />
              <StepRow label={t('createMatiere.breadModule')} value={findMod(univ.module_id)?.name}  done={!!univ.module_id} />
            </div>

            <div className="hier-selects">
              <UniversitySelect value={univ.univ_id ? Number(univ.univ_id) : null} onChange={(id) => setU('univ_id', id || '', ['dept_id','spec_id','cycle_id','level_id','period_id','module_id'])} />
              <DepSelect label={t('createMatiere.stepDept')}   value={univ.dept_id}   onChange={(v) => setU('dept_id', v, ['spec_id','module_id'])}              options={deptOptions.map(d=>({id:d.id,label:`${d.name} [${d.code}]`}))}  disabled={!univ.univ_id}  placeholder={sel} />
              <DepSelect label={t('createMatiere.stepSpec')}   value={univ.spec_id}   onChange={(v) => setU('spec_id', v, ['module_id'])}                        options={specOptions.map(s=>({id:s.id,label:`${s.name} [${s.code}]`}))}  disabled={!univ.dept_id}  placeholder={sel} />
              <DepSelect label={t('createMatiere.stepCycle')}  value={univ.cycle_id}  onChange={(v) => setU('cycle_id', v, ['level_id','period_id','module_id'])} options={univCycles.map(c=>({id:c.id,label:c.name}))}                    placeholder={sel} />
              <DepSelect label={t('createMatiere.stepLevel')}  value={univ.level_id}  onChange={(v) => setU('level_id', v, ['period_id','module_id'])}            options={univLevels.map(l=>({id:l.id,label:l.name}))}                    disabled={!univ.cycle_id} placeholder={sel} />
              <DepSelect label={t('createMatiere.stepPeriod')} value={univ.period_id} onChange={(v) => setU('period_id', v, ['module_id'])}                      options={univPeriods.map(p=>({id:p.id,label:p.name}))}                   disabled={!univ.level_id} placeholder={sel} />
              <DepSelect label={t('createMatiere.stepModule')} value={univ.module_id} onChange={(v) => setU('module_id', v)}                                      options={moduleOptions.map(m=>({id:m.id,label:`${m.name} [${m.code}]`}))} disabled={!univ.univ_id} placeholder={t('createMatiere.selectModule')} />
              <label className="field"><span>{t('createMatiere.stepName')}</span><input value={univ.name} onChange={(e) => setUniv({...univ, name: e.target.value})} placeholder={t('createMatiere.univNamePlaceholder')} /></label>
              <label className="field"><span>{t('createMatiere.stepCoeff')}</span><input type="number" min={1} max={10} step="0.5" value={univ.coefficient} onChange={(e) => setUniv({...univ, coefficient: e.target.value})} /></label>
            </div>
          </>
        )}

        {mode === 'school' && (
          <>
            <div className="hier-breadcrumb">
              <StepRow label={t('createMatiere.breadCycle')} value={findCycle(school.cycle_id)?.name} done={!!school.cycle_id} />
              <StepRow label={t('createMatiere.breadLevel')} value={findLevel(school.level_id)?.name} done={!!school.level_id} />
            </div>

            <div className="hier-selects">
              <DepSelect label={t('createMatiere.schoolStep1')} value={school.cycle_id} onChange={(v) => setS('cycle_id', v, ['level_id'])} options={schoolCycles.map(c=>({id:c.id,label:c.name}))} placeholder={sel} />
              <DepSelect label={t('createMatiere.schoolStep2')} value={school.level_id} onChange={(v) => setS('level_id', v)} options={schoolLevels.map(l=>({id:l.id,label:l.name}))} disabled={!school.cycle_id} placeholder={sel} />
            </div>

            <div className="hier-fields">
              <label className="field">
                <span>{t('createMatiere.schoolStep3')}</span>
                <input value={school.name} onChange={(e) => setSchool({...school, name: e.target.value})} placeholder={t('createMatiere.schoolNamePlaceholder')} />
              </label>
              <label className="field">
                <span>{t('createMatiere.schoolStep4')}</span>
                <input type="number" min={1} max={20} step="0.5" value={school.coefficient} onChange={(e) => setSchool({...school, coefficient: e.target.value})} />
              </label>
            </div>
          </>
        )}

        <div className="wizard-actions" style={{ marginTop: '1.5rem' }}>
          <button type="button" className="btn btn--primary" onClick={save} disabled={loading}>
            {loading ? t('createMatiere.saving') : t('createMatiere.save')}
          </button>
        </div>
      </GlassCard>
    </div>
  );
}
