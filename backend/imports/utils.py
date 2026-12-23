import openpyxl
import csv
import io

# ── Synonymes pour la suggestion automatique de mapping ──────────────────────
FIELD_SYNONYMS = {
    # Élèves
    'full_name':           ['nom', 'name', 'nom complet', 'full name', 'élève', 'etudiant', 'student', 'prenom nom', 'nom prenom'],
    'gender':              ['genre', 'gender', 'sexe', 'sex', 'm/f'],
    'birth_date':          ['date naissance', 'naissance', 'dob', 'birth date', 'date de naissance', 'né le', 'nee le'],
    'nni':                 ['nni', 'cin', 'identifiant', 'numéro national', 'numero national', 'national id'],
    'registration_number': ['matricule', 'registration', 'numero inscription', 'numéro inscription', 'immatriculation'],
    'call_number':         ['numéro appel', 'numero appel', 'appel', 'call number', 'n° appel'],
    'parent_name':         ['nom parent', 'parent name', 'pere', 'mere', 'tuteur', 'nom tuteur', 'parent'],
    'parent_phone':        ['telephone parent', 'tel parent', 'phone parent', 'parent phone', 'tel', 'telephone', 'phone'],
    'class_name':          ['classe', 'class', 'nom classe', 'class name', 'section'],
    'student_type':        ['type élève', 'type eleve', 'type', 'student type'],
    # Classes
    'capacity':            ['capacité', 'capacite', 'capacity', 'places'],
    'academic_year_name':  ['année scolaire', 'annee scolaire', 'academic year', 'année', 'year'],
    # Matières structurées (communes école + université)
    'subject_name':        ['matière', 'matiere', 'subject', 'nom matière', 'nom matiere', 'cours', 'nom'],
    'coefficient':         ['coefficient', 'coeff', 'coef', 'weight'],
    'cycle_name':          ['cycle', 'cycle name', 'nom cycle'],
    'level_name':          ['niveau', 'level', 'nom niveau', 'année universitaire'],
    'period_name':         ['période', 'periode', 'semestre', 'trimestre', 'period', 'semester'],
    # Matières université uniquement
    'department_name':     ['département', 'departement', 'department', 'filière', 'filiere'],
    'specialty_name':      ['spécialité', 'specialite', 'specialty', 'option'],
    'module_name':         ['module', 'ue', 'unité enseignement', 'unite enseignement'],
}

AVAILABLE_FIELDS = {
    'students': [
        {'key': 'full_name',           'label': 'Nom complet élève',     'required': True},
        {'key': 'gender',              'label': 'Genre (male/female)',    'required': True},
        {'key': 'birth_date',          'label': 'Date de naissance',     'required': True},
        {'key': 'class_name',          'label': 'Nom de la classe',      'required': True},
        {'key': 'parent_name',         'label': 'Nom du parent',         'required': True},
        {'key': 'parent_phone',        'label': 'Téléphone parent',      'required': True},
        {'key': 'nni',                 'label': 'NNI',                   'required': False},
        {'key': 'registration_number', 'label': 'Matricule',             'required': False},
        {'key': 'call_number',         'label': "Numéro d'appel",        'required': False},
        {'key': 'student_type',        'label': 'Type (eleve_ecole / etudiant_universite)', 'required': False},
    ],
    'classes': [
        {'key': 'name',               'label': 'Nom de la classe',  'required': True},
        {'key': 'academic_year_name', 'label': 'Année scolaire',    'required': True},
        {'key': 'cycle_name',         'label': 'Nom du cycle',      'required': False},
        {'key': 'level_name',         'label': 'Nom du niveau',     'required': False},
        {'key': 'capacity',           'label': 'Capacité',          'required': False},
    ],
    # Matière simple (école sans structure)
    'subjects': [
        {'key': 'subject_name', 'label': 'Nom de la matière', 'required': True},
    ],
    # Matière structurée école (cycle → niveau → trimestre)
    'school_subjects': [
        {'key': 'subject_name', 'label': 'Nom de la matière',   'required': True},
        {'key': 'coefficient',  'label': 'Coefficient',          'required': True},
        {'key': 'cycle_name',   'label': 'Nom du cycle',         'required': True},
        {'key': 'level_name',   'label': 'Nom du niveau',        'required': True},
        {'key': 'period_name',  'label': 'Trimestre / Semestre', 'required': True},
    ],
    # Matière structurée université (cycle → niveau → semestre → département → spécialité → module)
    'university_subjects': [
        {'key': 'subject_name',    'label': 'Nom de la matière', 'required': True},
        {'key': 'coefficient',     'label': 'Coefficient',       'required': True},
        {'key': 'cycle_name',      'label': 'Nom du cycle',      'required': True},
        {'key': 'level_name',      'label': 'Nom du niveau',     'required': True},
        {'key': 'period_name',     'label': 'Semestre',          'required': True},
        {'key': 'department_name', 'label': 'Département',       'required': True},
        {'key': 'specialty_name',  'label': 'Spécialité',        'required': True},
        {'key': 'module_name',     'label': 'Module',            'required': True},
    ],
}


def validate_mapping(import_type, mapping):
    """
    Vérifie que tous les champs required sont présents dans le mapping.
    Retourne la liste des champs manquants (vide = OK).
    """
    fields = AVAILABLE_FIELDS.get(import_type, [])
    mapped_fields = set(v for v in mapping.values() if v)
    missing = [
        f['label']
        for f in fields
        if f['required'] and f['key'] not in mapped_fields
    ]
    return missing


def suggest_mapping(columns):
    """Retourne un dict {colonne_excel: champ_systeme | None}."""
    mapping = {}
    for col in columns:
        col_lower = col.strip().lower()
        matched = None
        for field, synonyms in FIELD_SYNONYMS.items():
            if col_lower in synonyms or col_lower == field:
                matched = field
                break
        mapping[col] = matched
    return mapping


def read_excel(file) -> tuple[list, list]:
    """Lit un .xlsx ou .csv et retourne (columns, rows)."""
    name = getattr(file, 'name', '')
    ext  = name.rsplit('.', 1)[-1].lower() if '.' in name else ''

    if ext == 'xls':
        raise ValueError("Le format .xls n'est pas supporté. Convertissez le fichier en .xlsx ou .csv.")

    if ext == 'csv':
        raw = file.read()
        # Essai UTF-8 puis latin-1 (encodage fréquent des exports Excel francophones)
        for encoding in ('utf-8-sig', 'latin-1', 'cp1252'):
            try:
                content = raw.decode(encoding)
                break
            except UnicodeDecodeError:
                continue
        else:
            raise ValueError("Encodage du fichier CSV non reconnu.")
        reader = csv.reader(io.StringIO(content))
        rows = list(reader)
        if not rows:
            return [], []
        columns = [str(c).strip() for c in rows[0]]
        data_rows = [[str(c).strip() for c in r] for r in rows[1:] if any(c.strip() for c in r)]
        return columns, data_rows
    else:
        wb = openpyxl.load_workbook(file, read_only=True, data_only=True)
        ws = wb.active
        rows = list(ws.iter_rows(values_only=True))
        wb.close()
        if not rows:
            return [], []
        columns = [str(c).strip() if c is not None else '' for c in rows[0]]
        data_rows = [
            [str(c).strip() if c is not None else '' for c in r]
            for r in rows[1:]
            if any(c is not None and str(c).strip() for c in r)
        ]
        return columns, data_rows
