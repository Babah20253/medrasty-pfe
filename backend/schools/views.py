from django.http import HttpResponse
from django.db.models import Count, Q
from django.db.models.functions import TruncMonth
from openpyxl import Workbook
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.models import User
from accounts.permissions import IsSuperAdmin
from activity_logs.mixins import ActivityLogMixin
from schools.models import School, SchoolDocument
from schools.serializers import SchoolCreateWithDirectorSerializer, SchoolDocumentSerializer, SchoolSerializer


LEGACY_SCHOOL_TYPES = {'primary', 'college', 'high_school'}


def normalize_school_type(value):
	if not value:
		return value
	normalized = str(value).strip().lower()
	if normalized in LEGACY_SCHOOL_TYPES:
		return School.SchoolType.SCHOOL
	return normalized


class SchoolViewSet(
	mixins.CreateModelMixin,
	mixins.ListModelMixin,
	mixins.RetrieveModelMixin,
	mixins.UpdateModelMixin,
	mixins.DestroyModelMixin,
	viewsets.GenericViewSet
):
	permission_classes = [IsAuthenticated, IsSuperAdmin]

	def get_queryset(self):
		queryset = School.objects.all().order_by('-created_at')
		search = self.request.query_params.get('search')
		institution_type = normalize_school_type(
			self.request.query_params.get('type') or self.request.query_params.get('school_type')
		)
		is_active = self.request.query_params.get('is_active')

		if search:
			queryset = queryset.filter(Q(name__icontains=search) | Q(code__icontains=search))
		if institution_type:
			queryset = queryset.filter(school_type=institution_type)
		if is_active is not None:
			normalized = is_active.strip().lower()
			if normalized in {'true', '1', 'yes'}:
				queryset = queryset.filter(is_active=True)
			elif normalized in {'false', '0', 'no'}:
				queryset = queryset.filter(is_active=False)

		return queryset

	def get_serializer_class(self):
		if self.action == 'create':
			return SchoolCreateWithDirectorSerializer
		return SchoolSerializer

	def _build_statistics_payload(self):
		total_schools = School.objects.count()
		active_schools = School.objects.filter(is_active=True).count()
		schools_count = School.objects.filter(school_type=School.SchoolType.SCHOOL).count()
		universities_count = School.objects.filter(school_type=School.SchoolType.UNIVERSITY).count()
		total_users = User.objects.count()
		institutions_growth_by_month_qs = (
			School.objects.annotate(month=TruncMonth('created_at'))
			.values('month')
			.annotate(count=Count('id'))
			.order_by('month')
		)
		institutions_growth_by_month = [
			{
				'month': item['month'].strftime('%Y-%m'),
				'count': item['count'],
			}
			for item in institutions_growth_by_month_qs
		]
		users_growth_by_month_qs = (
			User.objects.annotate(month=TruncMonth('created_at'))
			.values('month')
			.annotate(count=Count('id'))
			.order_by('month')
		)
		users_growth_by_month = [
			{
				'month': item['month'].strftime('%Y-%m'),
				'count': item['count'],
			}
			for item in users_growth_by_month_qs
		]

		schools_with_students = School.objects.annotate(
			student_count=Count('parents', filter=Q(parents__user__is_active=True))
		).values('id', 'name', 'code', 'school_type', 'is_active', 'logo', 'student_count').order_by('-student_count')

		total_students = User.objects.filter(
			role=User.Role.PARENT,
			parent_profile__school__isnull=False,
			is_active=True
		).count()

		return {
			'total_institutions': total_schools,
			'total_schools': total_schools,
			'schools_count': schools_count,
			'universities_count': universities_count,
			'total_users': total_users,
			'institutions_growth_by_month': institutions_growth_by_month,
			'users_growth_by_month': users_growth_by_month,
			'active_institutions': active_schools,
			'active_schools': active_schools,
			'total_students': total_students,
			'institutions_detail': list(schools_with_students),
			'schools_detail': list(schools_with_students),
		}

	def create(self, request, *args, **kwargs):
		serializer = self.get_serializer(data=request.data)
		serializer.is_valid(raise_exception=True)
		school = serializer.save()
		return Response(SchoolSerializer(school).data, status=status.HTTP_201_CREATED)

	def destroy(self, request, *args, **kwargs):
		"""Supprimer une institution et son directeur associé."""
		school = self.get_object()
		school.delete()
		return Response(
			{'detail': f'Institution {school.name} et son directeur ont été supprimés.'},
			status=status.HTTP_204_NO_CONTENT
		)

	@action(detail=True, methods=['post'], url_path='deactivate')
	def deactivate(self, request, pk=None):
		"""Désactiver une institution et son directeur associé."""
		school = self.get_object()
		if not school.is_active:
			return Response({'detail': 'Cette institution est déjà inactive.'}, status=status.HTTP_400_BAD_REQUEST)
		
		school.deactivate()
		return Response(
			{'detail': f'Institution {school.name} et son directeur ont été désactivés.'},
			status=status.HTTP_200_OK
		)

	@action(detail=True, methods=['post'], url_path='activate')
	def activate(self, request, pk=None):
		"""Réactiver une institution et son directeur associé."""
		school = self.get_object()
		if school.is_active:
			return Response({'detail': 'Cette institution est déjà active.'}, status=status.HTTP_400_BAD_REQUEST)

		school.is_active = True
		school.save(update_fields=['is_active'])
		User.objects.filter(director_profile__school=school).update(is_active=True)
		return Response(
			{'detail': f'Institution {school.name} et son directeur ont été réactivés.'},
			status=status.HTTP_200_OK
		)

	@action(detail=True, methods=['patch'], url_path='logo',
			parser_classes=[MultiPartParser])
	def upload_logo(self, request, pk=None):
		school = self.get_object()
		file = request.FILES.get('logo')
		if not file:
			return Response({'logo': 'Image requise.'}, status=400)
		school.logo = file
		school.save(update_fields=['logo'])
		return Response(SchoolSerializer(school, context={'request': request}).data)

	@action(detail=False, methods=['get'], url_path='mine',
			permission_classes=[IsAuthenticated])
	def mine(self, request):
		"""Retourne l'école de l'utilisateur connecté (tous rôles sauf superadmin)."""
		user = request.user
		if not user.school_id:
			return Response({'detail': 'Aucun établissement associé à votre compte.'}, status=403)
		try:
			school = School.objects.get(pk=user.school_id)
		except School.DoesNotExist:
			return Response({'detail': 'Établissement introuvable.'}, status=404)
		return Response(SchoolSerializer(school, context={'request': request}).data)

	@action(detail=False, methods=['get'], url_path='statistics')
	def statistics(self, request):
		"""Retourner les statistiques des institutions et des élèves."""
		return Response(self._build_statistics_payload(), status=status.HTTP_200_OK)

	@action(detail=False, methods=['get'], url_path='statistics/export-excel')
	def export_statistics_excel(self, request):
		"""Exporter les statistiques globales en fichier Excel."""
		stats = self._build_statistics_payload()
		workbook = Workbook()

		summary_sheet = workbook.active
		summary_sheet.title = 'Summary'
		summary_sheet.append(['Metric', 'Value'])
		summary_sheet.append(['Total institutions', stats['total_institutions']])
		summary_sheet.append(['Active institutions', stats['active_institutions']])
		summary_sheet.append(['Schools', stats['schools_count']])
		summary_sheet.append(['Universities', stats['universities_count']])
		summary_sheet.append(['Total users', stats['total_users']])
		summary_sheet.append(['Total students', stats['total_students']])

		detail_sheet = workbook.create_sheet(title='Institutions')
		detail_sheet.append(['ID', 'Name', 'Code', 'Student count'])
		for item in stats['institutions_detail']:
			detail_sheet.append([item['id'], item['name'], item['code'], item['student_count']])

		institution_growth_sheet = workbook.create_sheet(title='Institution growth')
		institution_growth_sheet.append(['Month', 'Count'])
		for item in stats['institutions_growth_by_month']:
			institution_growth_sheet.append([item['month'], item['count']])

		user_growth_sheet = workbook.create_sheet(title='User growth')
		user_growth_sheet.append(['Month', 'Count'])
		for item in stats['users_growth_by_month']:
			user_growth_sheet.append([item['month'], item['count']])

		response = HttpResponse(
			content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
		)
		response['Content-Disposition'] = 'attachment; filename="superadmin_statistics.xlsx"'
		workbook.save(response)
		return response


def _is_in_roles(user, *roles):
	return user.role in set(roles)


class SchoolDocumentViewSet(ActivityLogMixin, viewsets.ModelViewSet):
	serializer_class = SchoolDocumentSerializer
	permission_classes = [IsAuthenticated]
	log_target_type = 'school_document'
	log_target_name_field = 'label'

	def get_queryset(self):
		user = self.request.user
		qs = SchoolDocument.objects.select_related('school')
		if user.role == User.Role.SUPERADMIN:
			school_id = self.request.query_params.get('school_id')
			if school_id:
				qs = qs.filter(school_id=school_id)
			return qs
		if user.school_id is None:
			return SchoolDocument.objects.none()
		qs = qs.filter(school_id=user.school_id)
		return qs

	def perform_create(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can upload school documents.')
		school = serializer.validated_data['school']
		if self.request.user.role != User.Role.SUPERADMIN and school.id != self.request.user.school_id:
			raise PermissionDenied('Document must belong to your school.')
		super().perform_create(serializer)

	def perform_update(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can update school documents.')
		super().perform_update(serializer)

	def perform_destroy(self, instance):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can delete school documents.')
		instance.file.delete(save=False)
		super().perform_destroy(instance)

	@action(detail=False, methods=['post'], url_path='bulk-upload')
	def bulk_upload(self, request):
		if not _is_in_roles(request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can upload school documents.')

		school_id = request.data.get('school')
		if not school_id:
			return Response({'school': 'Ce champ est requis.'}, status=status.HTTP_400_BAD_REQUEST)

		try:
			school = School.objects.get(pk=school_id)
		except School.DoesNotExist:
			return Response({'school': 'Institution introuvable.'}, status=status.HTTP_404_NOT_FOUND)

		if request.user.role != User.Role.SUPERADMIN and school.id != request.user.school_id:
			raise PermissionDenied('Document must belong to your school.')

		files = request.FILES.getlist('files')
		document_types = request.POST.getlist('document_types')
		labels = request.POST.getlist('labels')

		if not files:
			return Response({'files': 'Aucun fichier fourni.'}, status=status.HTTP_400_BAD_REQUEST)

		created = []
		for i, file in enumerate(files):
			doc_type = document_types[i] if i < len(document_types) else SchoolDocument.DocumentType.OTHER
			label = labels[i] if i < len(labels) else ''
			doc = SchoolDocument.objects.create(
				school=school,
				document_type=doc_type,
				label=label,
				file=file,
			)
			created.append(SchoolDocumentSerializer(doc, context={'request': request}).data)

		return Response(created, status=status.HTTP_201_CREATED)
