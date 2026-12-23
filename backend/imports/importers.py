from datetime import datetime
from django.db import transaction, IntegrityError
from academics.models import (
    SchoolClass, Student, Subject, StructuredSubject,
    AcademicYear, StudyCycle, CycleLevel, LevelPeriod,
    UniversityDepartment, DepartmentSpecialty, AcademicModule,
)
from accounts.models import User, ParentProfile


def _build_index(columns, mapping):
    """
    Retourne un dict {field_key: col_index} en se basant sur la position
    réelle de chaque colonne dans le fichier (columns list), pas sur l'ordre
    du mapping envoyé par le frontend.
    """
    col_position = {col: i for i, col in enumerate(columns)}
    index = {}
    for col, field in mapping.items():
        if field and col in col_position:
            index[field] = col_position[col]
    return index


def _get(row, index, field):
    """Retourne la valeur d'un champ depuis une ligne via l'index de position."""
    i = index.get(field)
    if i is None or i >= len(row):
        return ''
    return str(row[i]).strip()


def _ignored_columns(columns, mapping):
    return [col for col in columns if not mapping.get(col)]


def _parse_capacity(raw):
    """Parse un nombre entier depuis une cellule qui peut contenir un float."""
    try:
        return int(float(str(raw).replace(',', '.')))
    except (ValueError, TypeError):
        return None


# ─────────────────────────────────────────────────────────────────────────────
#  IMPORT ÉLÈVES
# ─────────────────────────────────────────────────────────────────────────────
def _find_existing_student(school, nni, reg, full_name, birth):
    """
    Cherche un élève existant dans cet ordre de priorité :
    1. Par NNI (identifiant national)
    2. Par matricule
    3. Par nom + date de naissance (fallback)
    Retourne l'instance Student ou None.
    """
    if nni:
        s = Student.objects.filter(school=school, nni=nni).first()
        if s:
            return s
    if reg:
        s = Student.objects.filter(school=school, registration_number=reg).first()
        if s:
            return s
    # Fallback : nom exact + date de naissance dans le même établissement
    return Student.objects.filter(
        school=school,
        full_name__iexact=full_name,
        birth_date=birth,
    ).first()


def import_students(rows, mapping, school, columns):
    created = 0
    updated = 0
    skipped = 0
    errors  = []
    index   = _build_index(columns, mapping)

    def get(row, field):
        return _get(row, index, field)

    seen_call_numbers = {}  # (class_id, call_number) → row number

    with transaction.atomic():
        for i, row in enumerate(rows, start=2):
            full_name    = get(row, 'full_name')
            gender       = get(row, 'gender')
            birth_date   = get(row, 'birth_date')
            class_name   = get(row, 'class_name')
            parent_name  = get(row, 'parent_name')
            parent_phone = get(row, 'parent_phone')

            if not all([full_name, gender, birth_date, class_name, parent_name, parent_phone]):
                errors.append({'row': i, 'data': full_name or '?', 'reason': 'Champs obligatoires manquants'})
                continue

            # Genre
            gender_val = gender.lower()
            if gender_val in ('m', 'male', 'masculin', 'h', 'homme'):
                gender_val = 'male'
            elif gender_val in ('f', 'female', 'feminin', 'féminin', 'femme'):
                gender_val = 'female'
            else:
                errors.append({'row': i, 'data': full_name, 'reason': f"Genre inconnu : '{gender}'"})
                continue

            # Date de naissance
            birth = None
            for fmt in ('%Y-%m-%d', '%d/%m/%Y', '%d-%m-%Y', '%m/%d/%Y'):
                try:
                    birth = datetime.strptime(birth_date, fmt).date()
                    break
                except ValueError:
                    pass
            if not birth:
                errors.append({'row': i, 'data': full_name, 'reason': f"Date invalide : '{birth_date}'"})
                continue

            # Classe
            school_class = SchoolClass.objects.filter(school=school, name__iexact=class_name, is_active=True).first()
            if not school_class:
                errors.append({'row': i, 'data': full_name, 'reason': f"Classe introuvable : '{class_name}'"})
                continue

            # Champs optionnels
            nni      = get(row, 'nni')
            reg      = get(row, 'registration_number')
            call_raw = get(row, 'call_number')
            call_num = _parse_capacity(call_raw) if call_raw else None

            stype_raw = get(row, 'student_type') or 'eleve_ecole'
            stype_map = {
                'eleve_ecole': 'eleve_ecole', 'ecole': 'eleve_ecole', 'school': 'eleve_ecole',
                'etudiant_universite': 'etudiant_universite', 'universite': 'etudiant_universite', 'university': 'etudiant_universite',
            }
            student_type = stype_map.get(stype_raw.lower(), 'eleve_ecole')

            # Parent — création automatique si inexistant
            parent_profile = ParentProfile.objects.filter(user__phone=parent_phone, school=school).first()
            if not parent_profile:
                existing_user = User.objects.filter(phone=parent_phone).first()
                if existing_user and existing_user.role != 'parent':
                    errors.append({
                        'row': i, 'data': full_name,
                        'reason': f"Le numéro {parent_phone} appartient déjà à un compte ({existing_user.role})"
                    })
                    continue
                if not existing_user:
                    existing_user = User.objects.create_user(
                        phone=parent_phone,
                        full_name=parent_name,
                        role='parent',
                        password=parent_phone,
                    )
                parent_profile = ParentProfile.objects.create(user=existing_user, school=school)

            # ── Recherche élève existant (upsert) ────────────────────────────
            existing = _find_existing_student(school, nni, reg, full_name, birth)

            if existing:
                # Mise à jour des champs manquants ou modifiés
                changed = []

                if nni and not existing.nni:
                    existing.nni = nni
                    changed.append('nni')

                if reg and not existing.registration_number:
                    existing.registration_number = reg
                    changed.append('registration_number')

                if existing.current_class_id != school_class.pk:
                    existing.current_class  = school_class
                    existing.academic_year  = school_class.academic_year
                    changed += ['current_class', 'academic_year']

                if call_num is not None and existing.call_number != call_num:
                    # Vérifier que ce numéro d'appel n'est pas déjà pris dans la nouvelle classe
                    key = (school_class.pk, call_num)
                    conflict = (
                        key in seen_call_numbers or
                        Student.objects.filter(
                            current_class=school_class,
                            academic_year=school_class.academic_year,
                            call_number=call_num,
                        ).exclude(pk=existing.pk).exists()
                    )
                    if conflict:
                        errors.append({'row': i, 'data': full_name, 'reason': f"Numéro d'appel {call_num} déjà pris"})
                        continue
                    existing.call_number = call_num
                    changed.append('call_number')
                    seen_call_numbers[(school_class.pk, call_num)] = i

                if changed:
                    try:
                        existing.save(update_fields=changed)
                        updated += 1
                    except IntegrityError as e:
                        errors.append({'row': i, 'data': full_name, 'reason': f"Erreur mise à jour : {str(e)}"})
                else:
                    skipped += 1  # existe déjà, rien à changer

            else:
                # ── Nouvel élève ─────────────────────────────────────────────
                if call_num is not None:
                    key = (school_class.pk, call_num)
                    if key in seen_call_numbers:
                        errors.append({
                            'row': i, 'data': full_name,
                            'reason': f"Numéro d'appel {call_num} déjà utilisé dans ce fichier (ligne {seen_call_numbers[key]})"
                        })
                        continue
                    if Student.objects.filter(current_class=school_class, academic_year=school_class.academic_year, call_number=call_num).exists():
                        errors.append({'row': i, 'data': full_name, 'reason': f"Numéro d'appel {call_num} déjà pris dans cette classe"})
                        continue
                    seen_call_numbers[key] = i

                try:
                    Student.objects.create(
                        school=school,
                        parent=parent_profile,
                        current_class=school_class,
                        academic_year=school_class.academic_year,
                        full_name=full_name,
                        gender=gender_val,
                        birth_date=birth,
                        nni=nni,
                        registration_number=reg,
                        call_number=call_num,
                        student_type=student_type,
                    )
                    created += 1
                except IntegrityError as e:
                    errors.append({'row': i, 'data': full_name, 'reason': f"Erreur base de données : {str(e)}"})

    return {
        'created': created,
        'updated': updated,
        'skipped': skipped,
        'errors':  errors,
        'ignored_columns': _ignored_columns(columns, mapping),
    }


# ─────────────────────────────────────────────────────────────────────────────
#  IMPORT CLASSES
# ─────────────────────────────────────────────────────────────────────────────
def import_classes(rows, mapping, school, columns):
    created = 0
    skipped = 0
    errors = []
    index = _build_index(columns, mapping)

    def get(row, field):
        return _get(row, index, field)

    with transaction.atomic():
        for i, row in enumerate(rows, start=2):
            name               = get(row, 'name')
            academic_year_name = get(row, 'academic_year_name')

            if not name or not academic_year_name:
                errors.append({'row': i, 'data': name or '?', 'reason': 'Nom et année scolaire obligatoires'})
                continue

            academic_year = AcademicYear.objects.filter(school=school, name=academic_year_name).first()
            if not academic_year:
                errors.append({'row': i, 'data': name, 'reason': f"Année scolaire introuvable : '{academic_year_name}'"})
                continue

            cycle_name = get(row, 'cycle_name')
            level_name = get(row, 'level_name')
            cycle      = StudyCycle.objects.filter(name__iexact=cycle_name).first() if cycle_name else None
            # Chercher le niveau dans le cycle trouvé pour éviter les ambiguïtés
            if level_name and cycle:
                level = CycleLevel.objects.filter(cycle=cycle, name__iexact=level_name).first()
            elif level_name:
                level = CycleLevel.objects.filter(name__iexact=level_name).first()
            else:
                level = None
            capacity   = _parse_capacity(get(row, 'capacity'))

            if SchoolClass.objects.filter(school=school, name__iexact=name, academic_year=academic_year).exists():
                skipped += 1
                continue

            try:
                SchoolClass.objects.create(
                    school=school, name=name, academic_year=academic_year,
                    cycle=cycle, cycle_level=level, capacity=capacity,
                )
                created += 1
            except IntegrityError as e:
                errors.append({'row': i, 'data': name, 'reason': f"Erreur base de données : {str(e)}"})

    return {'created': created, 'skipped': skipped, 'errors': errors, 'ignored_columns': _ignored_columns(columns, mapping)}


# ─────────────────────────────────────────────────────────────────────────────
#  IMPORT MATIÈRES SIMPLES (Subject)
# ─────────────────────────────────────────────────────────────────────────────
def import_subjects(rows, mapping, school, columns):
    created = 0
    skipped = 0
    errors = []
    index = _build_index(columns, mapping)

    def get(row, field):
        return _get(row, index, field)

    with transaction.atomic():
        for i, row in enumerate(rows, start=2):
            name = get(row, 'subject_name')
            if not name:
                errors.append({'row': i, 'data': '?', 'reason': 'Nom de matière manquant'})
                continue

            if Subject.objects.filter(name__iexact=name).exists():
                skipped += 1
                continue

            Subject.objects.create(name=name)
            created += 1

    return {'created': created, 'skipped': skipped, 'errors': errors, 'ignored_columns': _ignored_columns(columns, mapping)}


# ─────────────────────────────────────────────────────────────────────────────
#  IMPORT MATIÈRES STRUCTURÉES ÉCOLE (StructuredSubject mode=school)
# ─────────────────────────────────────────────────────────────────────────────
def import_school_subjects(rows, mapping, school, columns):
    created = 0
    skipped = 0
    errors = []
    index = _build_index(columns, mapping)

    def get(row, field):
        return _get(row, index, field)

    with transaction.atomic():
        for i, row in enumerate(rows, start=2):
            name        = get(row, 'subject_name')
            coeff_raw   = get(row, 'coefficient')
            cycle_name  = get(row, 'cycle_name')
            level_name  = get(row, 'level_name')
            period_name = get(row, 'period_name')

            if not name:
                errors.append({'row': i, 'data': '?', 'reason': 'Nom de matière manquant'})
                continue

            # Coefficient
            try:
                coeff = float(coeff_raw.replace(',', '.'))
            except (ValueError, AttributeError):
                errors.append({'row': i, 'data': name, 'reason': f"Coefficient invalide : '{coeff_raw}'"})
                continue

            # Cycle
            cycle = StudyCycle.objects.filter(name__iexact=cycle_name, institution_type='school').first()
            if not cycle:
                errors.append({'row': i, 'data': name, 'reason': f"Cycle introuvable : '{cycle_name}'"})
                continue

            # Niveau
            level = CycleLevel.objects.filter(cycle=cycle, name__iexact=level_name).first()
            if not level:
                errors.append({'row': i, 'data': name, 'reason': f"Niveau introuvable : '{level_name}' dans cycle '{cycle_name}'"})
                continue

            # Période (trimestre)
            period = LevelPeriod.objects.filter(level=level, name__iexact=period_name).first()
            if not period:
                errors.append({'row': i, 'data': name, 'reason': f"Période introuvable : '{period_name}' dans niveau '{level_name}'"})
                continue

            # Doublon
            if StructuredSubject.objects.filter(mode='school', cycle=cycle, level=level, period=period, name__iexact=name).exists():
                skipped += 1
                continue

            try:
                StructuredSubject.objects.create(
                    mode='school', cycle=cycle, level=level, period=period,
                    name=name, coefficient=coeff,
                )
                created += 1
            except IntegrityError as e:
                errors.append({'row': i, 'data': name, 'reason': f"Erreur base de données : {str(e)}"})

    return {'created': created, 'skipped': skipped, 'errors': errors, 'ignored_columns': _ignored_columns(columns, mapping)}


# ─────────────────────────────────────────────────────────────────────────────
#  IMPORT MATIÈRES STRUCTURÉES UNIVERSITÉ (StructuredSubject mode=university)
# ─────────────────────────────────────────────────────────────────────────────
def import_university_subjects(rows, mapping, school, columns):
    created = 0
    skipped = 0
    errors = []
    index = _build_index(columns, mapping)

    def get(row, field):
        return _get(row, index, field)

    with transaction.atomic():
        for i, row in enumerate(rows, start=2):
            name            = get(row, 'subject_name')
            coeff_raw       = get(row, 'coefficient')
            cycle_name      = get(row, 'cycle_name')
            level_name      = get(row, 'level_name')
            period_name     = get(row, 'period_name')
            department_name = get(row, 'department_name')
            specialty_name  = get(row, 'specialty_name')
            module_name     = get(row, 'module_name')

            if not name:
                errors.append({'row': i, 'data': '?', 'reason': 'Nom de matière manquant'})
                continue

            # Coefficient
            try:
                coeff = float(coeff_raw.replace(',', '.'))
            except (ValueError, AttributeError):
                errors.append({'row': i, 'data': name, 'reason': f"Coefficient invalide : '{coeff_raw}'"})
                continue

            # Cycle université
            cycle = StudyCycle.objects.filter(name__iexact=cycle_name, institution_type='university').first()
            if not cycle:
                errors.append({'row': i, 'data': name, 'reason': f"Cycle université introuvable : '{cycle_name}'"})
                continue

            # Niveau
            level = CycleLevel.objects.filter(cycle=cycle, name__iexact=level_name).first()
            if not level:
                errors.append({'row': i, 'data': name, 'reason': f"Niveau introuvable : '{level_name}'"})
                continue

            # Semestre
            period = LevelPeriod.objects.filter(level=level, name__iexact=period_name).first()
            if not period:
                errors.append({'row': i, 'data': name, 'reason': f"Semestre introuvable : '{period_name}'"})
                continue

            # Département
            department = UniversityDepartment.objects.filter(university=school, name__iexact=department_name).first()
            if not department:
                errors.append({'row': i, 'data': name, 'reason': f"Département introuvable : '{department_name}'"})
                continue

            # Spécialité
            specialty = DepartmentSpecialty.objects.filter(department=department, name__iexact=specialty_name).first()
            if not specialty:
                errors.append({'row': i, 'data': name, 'reason': f"Spécialité introuvable : '{specialty_name}'"})
                continue

            # Module
            module = AcademicModule.objects.filter(
                specialty=specialty, level=level, period=period, name__iexact=module_name
            ).first()
            if not module:
                errors.append({'row': i, 'data': name, 'reason': f"Module introuvable : '{module_name}'"})
                continue

            # Doublon
            if StructuredSubject.objects.filter(
                mode='university', cycle=cycle, level=level, period=period,
                module=module, name__iexact=name
            ).exists():
                skipped += 1
                continue

            try:
                StructuredSubject.objects.create(
                    mode='university',
                    cycle=cycle, level=level, period=period,
                    university=school,
                    department=department, specialty=specialty, module=module,
                    name=name, coefficient=coeff,
                )
                created += 1
            except IntegrityError as e:
                errors.append({'row': i, 'data': name, 'reason': f"Erreur base de données : {str(e)}"})

    return {'created': created, 'skipped': skipped, 'errors': errors, 'ignored_columns': _ignored_columns(columns, mapping)}
