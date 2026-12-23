from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser

from schools.models import School
from .utils import read_excel, suggest_mapping, AVAILABLE_FIELDS, validate_mapping
from .importers import (
    import_students, import_classes, import_subjects,
    import_school_subjects, import_university_subjects,
)

import json


# ─── Rôles autorisés par type d'import ───────────────────────────────────────
# students / classes → secrétaire, directeur, superadmin
# subjects           → directeur, superadmin seulement
IMPORT_ALLOWED_ROLES = {
    'students':            ('secretary', 'director', 'superadmin'),
    'classes':             ('secretary', 'director', 'superadmin'),
    'subjects':            ('director', 'superadmin'),
    'school_subjects':     ('director', 'superadmin'),
    'university_subjects': ('director', 'superadmin'),
}

VALID_IMPORT_TYPES = tuple(IMPORT_ALLOWED_ROLES.keys())
SUPPORTED_EXTENSIONS = ('xlsx', 'csv')

IMPORTERS = {
    'students':            import_students,
    'classes':             import_classes,
    'subjects':            import_subjects,
    'school_subjects':     import_school_subjects,
    'university_subjects': import_university_subjects,
}


def _check_permission(user, import_type):
    """
    Retourne None si OK, sinon un message d'erreur.
    """
    allowed = IMPORT_ALLOWED_ROLES.get(import_type, ())
    if user.role not in allowed:
        return f"Votre rôle ({user.role}) n'est pas autorisé pour ce type d'import."
    return None


def _resolve_school(user, school_id_param):
    """
    - SuperAdmin : doit fournir school_id
    - Directeur / Secrétaire : school_id est ignoré, on utilise leur école
    Retourne (school, error_response) — l'un des deux est None.
    """
    if user.role == 'superadmin':
        if not school_id_param:
            return None, Response({'detail': 'school_id obligatoire pour le super admin.'}, status=400)
        try:
            return School.objects.get(pk=school_id_param), None
        except School.DoesNotExist:
            return None, Response({'detail': 'École introuvable.'}, status=404)
    else:
        sid = user.school_id
        if not sid:
            return None, Response({'detail': 'Aucun établissement associé à votre compte.'}, status=403)
        try:
            return School.objects.get(pk=sid), None
        except School.DoesNotExist:
            return None, Response({'detail': 'Établissement introuvable.'}, status=404)


class ImportPreviewView(APIView):
    """
    POST /api/imports/preview/
    Body (multipart): file, import_type
    Retourne colonnes, aperçu 3 lignes, suggestion mapping, champs disponibles.
    """
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        file        = request.FILES.get('file')
        import_type = request.data.get('import_type', '').strip()

        if not file:
            return Response({'detail': 'Fichier manquant.'}, status=400)

        if import_type not in VALID_IMPORT_TYPES:
            return Response({'detail': f"import_type invalide. Valeurs : {', '.join(VALID_IMPORT_TYPES)}"}, status=400)

        error = _check_permission(request.user, import_type)
        if error:
            return Response({'detail': error}, status=403)

        ext = file.name.rsplit('.', 1)[-1].lower()
        if ext not in SUPPORTED_EXTENSIONS:
            return Response({'detail': f"Format non supporté. Utilisez : {', '.join(SUPPORTED_EXTENSIONS)}"}, status=400)

        try:
            columns, data_rows = read_excel(file)
        except Exception as e:
            return Response({'detail': f'Erreur de lecture : {str(e)}'}, status=400)

        if not columns:
            return Response({'detail': 'Le fichier est vide ou illisible.'}, status=400)

        columns = [c for c in columns if c]

        return Response({
            'columns':           columns,
            'preview_rows':      data_rows[:3],
            'total_rows':        len(data_rows),
            'suggested_mapping': suggest_mapping(columns),
            'available_fields':  AVAILABLE_FIELDS.get(import_type, []),
        })


class ImportExecuteView(APIView):
    """
    POST /api/imports/execute/
    Body (multipart):
      file, import_type,
      school_id  (obligatoire pour superadmin, ignoré pour les autres),
      mapping    (JSON : {"ColExcel": "champ_systeme" | null})
    """
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        file        = request.FILES.get('file')
        import_type = request.data.get('import_type', '').strip()
        school_id   = request.data.get('school_id')
        mapping_raw = request.data.get('mapping', '{}')

        if not file:
            return Response({'detail': 'Fichier manquant.'}, status=400)

        if import_type not in VALID_IMPORT_TYPES:
            return Response({'detail': f"import_type invalide. Valeurs : {', '.join(VALID_IMPORT_TYPES)}"}, status=400)

        # Vérification du rôle
        error = _check_permission(request.user, import_type)
        if error:
            return Response({'detail': error}, status=403)

        # Résolution de l'école
        school, err_response = _resolve_school(request.user, school_id)
        if err_response:
            return err_response

        # Parsing du mapping
        try:
            mapping = json.loads(mapping_raw) if isinstance(mapping_raw, str) else mapping_raw
        except json.JSONDecodeError:
            return Response({'detail': 'mapping doit être un JSON valide.'}, status=400)

        # Vérification des champs obligatoires
        missing_fields = validate_mapping(import_type, mapping)
        if missing_fields:
            return Response({
                'detail': 'Champs obligatoires manquants dans le mapping.',
                'missing_fields': missing_fields,
            }, status=400)

        ext = file.name.rsplit('.', 1)[-1].lower()
        if ext not in SUPPORTED_EXTENSIONS:
            return Response({'detail': f"Format non supporté. Utilisez : {', '.join(SUPPORTED_EXTENSIONS)}"}, status=400)

        try:
            columns, data_rows = read_excel(file)
        except Exception as e:
            return Response({'detail': f'Erreur de lecture : {str(e)}'}, status=400)

        if not data_rows:
            return Response({'detail': 'Aucune ligne de données trouvée.'}, status=400)

        result = IMPORTERS[import_type](data_rows, mapping, school, columns)
        result['total'] = len(data_rows)

        return Response(result, status=200)
