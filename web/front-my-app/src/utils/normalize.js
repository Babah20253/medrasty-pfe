/** Normalise les réponses Django API → format état frontend */

export const paginated = (data) => (Array.isArray(data) ? data : (data?.results ?? []));

/** Sépare un full_name en first_name / last_name */
const splitName = (full) => {
  const parts = (full || '').trim().split(/\s+/);
  return { first_name: parts[0] || '', last_name: parts.slice(1).join(' ') || '' };
};

export const normalizeSchool = (s) => {
  const logoRaw = s.logo || '';
  // URL serveur (http/https) → affichée comme <img src>
  const isServerUrl = logoRaw.startsWith('http://') || logoRaw.startsWith('https://');
  // base64 → affichée comme <img src>
  const isBase64 = logoRaw.startsWith('data:');
  const logoDisplay = logoRaw || (s.school_type === 'university' ? '🎓' : '🏫');
  return {
    id: s.id,
    name: s.name,
    code: s.code,
    type: s.school_type,
    address: s.address || '',
    phone: s.phone || '',
    logo: logoDisplay,
    image: (isServerUrl || isBase64) ? logoRaw : '',
    director_name: s.director?.full_name || '',
    director_phone: s.director?.phone || '',
    director_id: s.director?.id || null,
    is_active: s.is_active,
    created_at: s.created_at,
    updated_at: s.updated_at || s.created_at,
  };
};

export const normalizeStudent = (s) => ({
  id: s.id,
  matricule: s.registration_number || `ETU-${s.id}`,
  full_name: s.full_name || '',
  ...splitName(s.full_name || ''),
  birth_date: s.birth_date || '',
  gender: s.gender === 'male' ? 'M' : 'F',
  section_id: s.current_class?.id ?? s.current_class ?? s.class_id ?? null,
  class_id: s.current_class?.id ?? s.current_class ?? s.class_id ?? null,
  class_name: s.current_class_name || s.current_class?.name || s.class_name || '',
  level_name: s.level_name || '',
  school_cycle: s.school_cycle || '',
  parent_ids: s.parent ? [s.parent?.id ?? s.parent] : [],
  parent_full_name: s.parent_full_name || '',
  parent_phone: s.parent_phone || '',
  student_type: s.student_type || 'eleve_ecole',
  status: s.status || 'active',
  is_active: s.is_active !== false,
  call_number: s.call_number,
  specialty_id: s.specialty?.id ?? s.specialty ?? null,
  specialty_name: s.specialty_name || s.specialty?.name || '',
  academic_year: s.academic_year?.id ?? s.academic_year ?? null,
  nni: s.nni || '',
  profile_photo: s.profile_photo || null,
  parent_user_id: s.parent_user_id || null,
});

/**
 * Normalise un User depuis GET /api/accounts/users/
 * Attention : UserSerializer n'inclut PAS full_name — on utilise phone en fallback
 */
export const normalizeUser = (u) => {
  // full_name peut être absent du UserSerializer (mais présent dans la réponse login)
  const displayName = u.full_name || u.phone || '';
  return {
    id: u.id,
    name: displayName,
    full_name: displayName,
    ...splitName(displayName),
    phone: u.phone || '',
    role: u.role,
    is_active: u.is_active !== false,
    profile_photo: u.profile_photo || null,
    school_id: u.school_id || null,
    // Champs UI supplémentaires (non fournis par l'API)
    subject: '',
    email: '',
    hired_at: u.created_at?.slice(0, 10) || '',
    section_ids: [],
    rating: 4,
  };
};

export const normalizeClass = (c) => ({
  id: c.id,
  name: c.name,
  level_id: c.cycle_level?.id ?? c.level?.id ?? c.cycle_level ?? c.level ?? null,
  level_name: c.cycle_level_name || c.level_name || c.cycle_level?.name || c.level?.name || '',
  department_id: c.department?.id ?? c.department ?? null,
  department_name: c.department_name || c.department?.name || '',
  specialty_id: c.specialty?.id ?? c.specialty ?? null,
  specialty_name: c.specialty_name || c.specialty?.name || '',
  cycle_id: c.cycle?.id ?? c.cycle ?? null,
  cycle_name: c.cycle_name || c.cycle?.name || '',
  school_id: c.school?.id ?? c.school ?? null,
  capacity: c.capacity || 30,
  academic_year_id: c.academic_year?.id ?? c.academic_year ?? null,
  is_active: c.is_active !== false,
});

export const normalizeAbsence = (a) => ({
  id: a.id,
  student_id: a.student?.id ?? a.student ?? null,
  student_name: a.student?.full_name || a.student_name || '',
  subject_name: a.structured_subject_name || a.subject?.name || a.subject_name || '',
  date: a.date,
  is_justified: a.is_justified || false,
  proof_document: a.proof_document || null,
  status: a.is_justified ? 'justified' : 'absent',
});

export const normalizeIncident = (i) => ({
  id: i.id,
  student_id: i.student?.id ?? i.student ?? null,
  student_name: i.student?.full_name || '',
  title: i.title || '',
  description: i.description || '',
  type: 'incident',
  note: i.description || '',
  severity: i.severity || 'medium',
  date: i.date || '',
  created_at: i.created_at || '',
});

export const normalizeGrade = (g) => ({
  id: g.id,
  student_id: g.student?.id ?? g.student ?? null,
  student_name: g.student?.full_name || '',
  subject: g.subject?.name || '',
  subject_id: g.subject?.id ?? g.subject ?? null,
  type: g.type,
  test_number: g.test_number,
  value: parseFloat(g.value) || 0,
  score: parseFloat(g.value) || 0,
  max_score: 20,
  period_id: g.period?.id ?? g.period ?? null,
  period_name: g.period?.name || '',
  academic_year_id: g.academic_year?.id ?? g.academic_year ?? null,
  class_id: null,
  status: 'published',
  entered_by: g.entered_by?.full_name || '',
  created_at: g.created_at || '',
});

export const normalizeAnnouncement = (a) => ({
  id: a.id,
  title: a.title || '',
  body: a.message || a.body || '',
  message: a.message || a.body || '',
  audience: a.target_audience || 'parents',
  target_audience: a.target_audience || 'parents',
  is_published: true,
  published_at: a.sent_at || a.created_at || '',
  created_at: a.created_at || a.sent_at || '',
  recipient_count: a.recipient_count || 0,
});

export const normalizeInboxItem = (item) => {
  const ann = item.announcement || {};
  return {
    id: item.id,
    ...normalizeAnnouncement(ann),
    is_read: item.is_read || false,
    read_at: item.read_at || null,
    // Présent → message prof ; absent/vide → annonce secrétaire/admin
    teacher_name: item.teacher_name || '',
    subject_name: item.subject_name || '',
    // Photo de l'expéditeur (ajoutée dans announcement.created_by_photo)
    created_by_photo: ann.created_by_photo || null,
  };
};

export const normalizeTransferRequest = (r) => ({
  id: r.id,
  student_id: r.student?.id ?? r.student ?? null,
  student_name: r.student?.full_name || '',
  from_class_id: r.from_class?.id ?? r.from_class ?? null,
  from_class_name: r.from_class?.name || '',
  to_class_id: r.to_class?.id ?? r.to_class ?? null,
  to_class_name: r.to_class?.name || '',
  status: r.status || 'pending',
  reason: r.reason || '',
  created_at: r.created_at || '',
});

export const normalizeAssignment = (a) => ({
  id: a.id,
  teacher_id: a.teacher_profile_id ?? a.teacher?.id ?? a.teacher ?? null,
  teacher_name: a.teacher_full_name || a.teacher?.user?.full_name || a.teacher?.full_name || '',
  teacher_phone: a.teacher_phone_number || a.teacher?.user?.phone || '',
  teacher_photo: a.teacher_photo || a.teacher?.user?.profile_photo || a.teacher?.profile_photo || null,
  class_id: a.school_class?.id ?? a.school_class ?? null,
  class_name: a.class_name || a.school_class?.name || '',
  subject_id: a.structured_subject?.id ?? a.structured_subject ?? a.subject?.id ?? a.subject ?? null,
  subject_name: a.structured_subject_name || a.subject_name || a.structured_subject?.name || a.subject?.name || '',
  structured_subject_name: a.structured_subject_name || a.subject_name || '',
  department_name: a.department_name || '',
  specialty_id: a.specialty?.id ?? a.specialty ?? null,
  specialty_name: a.specialty_name || a.specialty?.name || '',
  cycle_name: a.cycle_name || '',
  cycle_level_name: a.cycle_level_name || '',
  period_id: a.period?.id ?? a.period ?? null,
  period_name: a.period_name || a.period?.name || '',
  academic_year_id: a.academic_year?.id ?? a.academic_year ?? null,
});
