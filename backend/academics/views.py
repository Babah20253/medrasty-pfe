from django.http import HttpResponse
from django.utils import timezone
from django.db.models import Count, Q
from openpyxl import Workbook
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from academics.models import (
	AcademicModule,
	AcademicYear,
	ClassChangeRequest,
	CycleLevel,
	DepartmentSpecialty,
	Level,
	LevelPeriod,
	SchoolClass,
	SpecialtyChangeRequest,
	StructuredSubject,
	StudyCycle,
	Student,
	StudentDocument,
	Subject,
	TeachingAssignment,
	UniversityDepartment,
)
from academics.services import sync_school_academic_year
from academics.serializers import (
	AcademicModuleSerializer,
    AcademicYearSerializer,
    ClassChangeRequestSerializer,
    ClassSerializer,
	CycleLevelSerializer,
	SpecialtyChangeRequestSerializer,
	DepartmentSpecialtySerializer,
	LevelPeriodSerializer,
    LevelSerializer,
	StructuredSubjectSerializer,
	StudyCycleSerializer,
    StudentSerializer,
    StudentDocumentSerializer,
    SubjectSerializer,
    TeachingAssignmentSerializer,
	UniversityDepartmentSerializer,
)
from accounts.models import SecretaryProfile, SupervisorProfile, TeacherProfile, User
from accounts.phone_validators import validate_mauritanian_phone
from accounts.permissions import IsSuperAdmin
from activity_logs.mixins import ActivityLogMixin
from schools.models import School


def _is_in_roles(user, *roles):
	return user.role in set(roles)


# ─── AcademicYear ───────────────────────────────────────────────────────────

class AcademicYearViewSet(viewsets.ModelViewSet):
	serializer_class = AcademicYearSerializer
	permission_classes = [IsAuthenticated]

	def get_queryset(self):
		user = self.request.user
		if user.role == User.Role.SUPERADMIN:
			for school in School.objects.all().only('id'):
				sync_school_academic_year(school)
		else:
			if user.school_id is not None:
				try:
					sync_school_academic_year(School.objects.get(id=user.school_id))
				except School.DoesNotExist:
					pass
		qs = AcademicYear.objects.select_related('school').all().order_by('-name')
		if user.role == User.Role.SUPERADMIN:
			return qs
		if user.school_id is None:
			return AcademicYear.objects.none()
		return qs.filter(school_id=user.school_id)

	def perform_create(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can manage academic years.')
		serializer.save()

	def perform_update(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can manage academic years.')
		serializer.save()

	def perform_destroy(self, instance):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can manage academic years.')
		instance.delete()


# ─── Level ──────────────────────────────────────────────────────────────────

class LevelViewSet(viewsets.ModelViewSet):
	serializer_class = LevelSerializer
	permission_classes = [IsAuthenticated]

	def get_queryset(self):
		user = self.request.user
		qs = Level.objects.all().order_by('order')
		params = self.request.query_params
		school_cycle = params.get('school_cycle')
		cycle_id = params.get('cycle_id')
		if school_cycle:
			qs = qs.filter(school_cycle=school_cycle)
		if cycle_id:
			# Retourne les niveaux qui ont des classes dans ce cycle
			school_id = user.school_id
			qs = qs.filter(
				classes__cycle_id=cycle_id,
				classes__school_id=school_id,
			).distinct()
		elif user.role == User.Role.SECRETARY:
			# Secrétaire spécialisé : limiter aux niveaux de son cycle
			try:
				sp = user.secretary_profile
				if not sp.is_general and sp.study_cycle_id:
					qs = qs.filter(
						classes__cycle_id=sp.study_cycle_id,
						classes__school_id=user.school_id,
					).distinct()
			except Exception:
				pass
		return qs

	def perform_create(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN):
			raise PermissionDenied('Only superadmin can manage levels.')
		serializer.save()

	def perform_update(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN):
			raise PermissionDenied('Only superadmin can manage levels.')
		serializer.save()

	def perform_destroy(self, instance):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN):
			raise PermissionDenied('Only superadmin can manage levels.')
		instance.delete()


# ─── Subject ─────────────────────────────────────────────────────────────────

class SubjectViewSet(viewsets.ModelViewSet):
	serializer_class = SubjectSerializer
	permission_classes = [IsAuthenticated]

	def get_queryset(self):
		return Subject.objects.all().order_by('name')

	def perform_create(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN):
			raise PermissionDenied('Only superadmin can manage subjects.')
		serializer.save()

	def perform_update(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN):
			raise PermissionDenied('Only superadmin can manage subjects.')
		serializer.save()

	def perform_destroy(self, instance):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN):
			raise PermissionDenied('Only superadmin can manage subjects.')
		instance.delete()


# ─── ClassChangeRequest ──────────────────────────────────────────────────────

class ClassChangeRequestViewSet(viewsets.ModelViewSet):
	serializer_class = ClassChangeRequestSerializer
	permission_classes = [IsAuthenticated]

	def get_queryset(self):
		user = self.request.user
		qs = ClassChangeRequest.objects.select_related(
			'student', 'from_class', 'to_class', 'requested_by', 'approved_by'
		).all().order_by('-created_at')
		if user.role == User.Role.SUPERADMIN:
			pass
		elif user.school_id is None:
			return ClassChangeRequest.objects.none()
		else:
			qs = qs.filter(student__school_id=user.school_id)
			if user.role == User.Role.SECRETARY:
				try:
					sp = user.secretary_profile
					if not sp.is_general:
						if sp.study_cycle_id:
							qs = qs.filter(student__current_class__cycle_id=sp.study_cycle_id)
						elif sp.school_cycle:
							qs = qs.filter(student__current_class__level__school_cycle=sp.school_cycle)
						elif sp.department_id:
							qs = qs.filter(student__current_class__department_id=sp.department_id)
						elif sp.specialty_id:
							qs = qs.filter(student__current_class__specialty_id=sp.specialty_id)
				except Exception:
					pass

		params = self.request.query_params
		school_cycle = params.get('school_cycle')
		department_id = params.get('department_id')
		specialty_id = params.get('specialty_id')
		if school_cycle:
			qs = qs.filter(student__current_class__level__school_cycle=school_cycle)
		if department_id:
			qs = qs.filter(student__current_class__department_id=department_id)
		if specialty_id:
			qs = qs.filter(student__current_class__specialty_id=specialty_id)
		return qs

	def perform_create(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SECRETARY, User.Role.SUPERADMIN):
			raise PermissionDenied('Only secretary or superadmin can request class changes.')
		# Automatically set requested_by to current secretary
		if self.request.user.role == User.Role.SECRETARY:
			serializer.save(requested_by=self.request.user.secretary_profile)
		else:
			serializer.save()

	@action(detail=True, methods=['post'], url_path='approve')
	def approve(self, request, pk=None):
		if not _is_in_roles(request.user, User.Role.DIRECTOR, User.Role.SUPERADMIN):
			return Response({'detail': 'Only director can approve class changes.'}, status=status.HTTP_403_FORBIDDEN)

		change_request = self.get_object()
		if change_request.status != ClassChangeRequest.Status.PENDING:
			return Response({'detail': 'Only pending requests can be approved.'}, status=status.HTTP_400_BAD_REQUEST)

		# Validate both classes belong to same school as user
		if request.user.role == User.Role.DIRECTOR and change_request.student.school_id != request.user.school_id:
			return Response({'detail': 'Cross-school approval is not allowed.'}, status=status.HTTP_403_FORBIDDEN)

		change_request.status = ClassChangeRequest.Status.APPROVED
		change_request.decided_at = timezone.now()
		if request.user.role == User.Role.DIRECTOR:
			change_request.approved_by = request.user.director_profile
		change_request.save()

		# Move student to new class
		change_request.student.current_class = change_request.to_class
		change_request.student.save(update_fields=['current_class'])

		return Response(ClassChangeRequestSerializer(change_request).data, status=status.HTTP_200_OK)

	@action(detail=True, methods=['post'], url_path='reject')
	def reject(self, request, pk=None):
		if not _is_in_roles(request.user, User.Role.DIRECTOR, User.Role.SUPERADMIN):
			return Response({'detail': 'Only director can reject class changes.'}, status=status.HTTP_403_FORBIDDEN)

		change_request = self.get_object()
		if change_request.status != ClassChangeRequest.Status.PENDING:
			return Response({'detail': 'Only pending requests can be rejected.'}, status=status.HTTP_400_BAD_REQUEST)

		if request.user.role == User.Role.DIRECTOR and change_request.student.school_id != request.user.school_id:
			return Response({'detail': 'Cross-school rejection is not allowed.'}, status=status.HTTP_403_FORBIDDEN)

		change_request.status = ClassChangeRequest.Status.REJECTED
		change_request.decided_at = timezone.now()
		if request.user.role == User.Role.DIRECTOR:
			change_request.approved_by = request.user.director_profile
		change_request.save()

		return Response(ClassChangeRequestSerializer(change_request).data, status=status.HTTP_200_OK)


class SpecialtyChangeRequestViewSet(viewsets.ModelViewSet):
	serializer_class = SpecialtyChangeRequestSerializer
	permission_classes = [IsAuthenticated]

	def get_queryset(self):
		user = self.request.user
		qs = SpecialtyChangeRequest.objects.select_related(
			'student', 'from_specialty', 'to_specialty', 'requested_by', 'approved_by'
		).all().order_by('-created_at')
		if user.role == User.Role.SUPERADMIN:
			pass
		elif user.school_id is None:
			return SpecialtyChangeRequest.objects.none()
		else:
			qs = qs.filter(student__school_id=user.school_id)
			if user.role == User.Role.SECRETARY:
				try:
					sp = user.secretary_profile
					if not sp.is_general:
						if sp.department_id:
							qs = qs.filter(student__current_class__department_id=sp.department_id)
						elif sp.specialty_id:
							qs = qs.filter(student__specialty_id=sp.specialty_id)
				except Exception:
					pass

		params = self.request.query_params
		department_id = params.get('department_id')
		specialty_id = params.get('specialty_id')
		if department_id:
			qs = qs.filter(student__current_class__department_id=department_id)
		if specialty_id:
			qs = qs.filter(student__specialty_id=specialty_id)
		return qs

	def perform_create(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SECRETARY, User.Role.SUPERADMIN):
			raise PermissionDenied('Only secretary or superadmin can request specialty changes.')
		if self.request.user.role == User.Role.SECRETARY:
			serializer.save(requested_by=self.request.user.secretary_profile)
		else:
			serializer.save()

	@action(detail=True, methods=['post'], url_path='approve')
	def approve(self, request, pk=None):
		if not _is_in_roles(request.user, User.Role.DIRECTOR, User.Role.SUPERADMIN):
			return Response({'detail': 'Only director can approve specialty changes.'}, status=status.HTTP_403_FORBIDDEN)

		change_request = self.get_object()
		if change_request.status != SpecialtyChangeRequest.Status.PENDING:
			return Response({'detail': 'Only pending requests can be approved.'}, status=status.HTTP_400_BAD_REQUEST)

		if request.user.role == User.Role.DIRECTOR and change_request.student.school_id != request.user.school_id:
			return Response({'detail': 'Cross-school approval is not allowed.'}, status=status.HTTP_403_FORBIDDEN)

		change_request.status = SpecialtyChangeRequest.Status.APPROVED
		change_request.decided_at = timezone.now()
		if request.user.role == User.Role.DIRECTOR:
			change_request.approved_by = request.user.director_profile
		change_request.save()

		change_request.student.specialty = change_request.to_specialty
		change_request.student.save(update_fields=['specialty'])

		return Response(SpecialtyChangeRequestSerializer(change_request).data, status=status.HTTP_200_OK)

	@action(detail=True, methods=['post'], url_path='reject')
	def reject(self, request, pk=None):
		if not _is_in_roles(request.user, User.Role.DIRECTOR, User.Role.SUPERADMIN):
			return Response({'detail': 'Only director can reject specialty changes.'}, status=status.HTTP_403_FORBIDDEN)

		change_request = self.get_object()
		if change_request.status != SpecialtyChangeRequest.Status.PENDING:
			return Response({'detail': 'Only pending requests can be rejected.'}, status=status.HTTP_400_BAD_REQUEST)

		if request.user.role == User.Role.DIRECTOR and change_request.student.school_id != request.user.school_id:
			return Response({'detail': 'Cross-school rejection is not allowed.'}, status=status.HTTP_403_FORBIDDEN)

		change_request.status = SpecialtyChangeRequest.Status.REJECTED
		change_request.decided_at = timezone.now()
		if request.user.role == User.Role.DIRECTOR:
			change_request.approved_by = request.user.director_profile
		change_request.save()

		return Response(SpecialtyChangeRequestSerializer(change_request).data, status=status.HTTP_200_OK)


class ClassViewSet(ActivityLogMixin, viewsets.ModelViewSet):
	serializer_class = ClassSerializer
	permission_classes = [IsAuthenticated]
	log_target_type = 'class'
	log_target_name_field = 'name'

	def get_queryset(self):
		user = self.request.user
		qs = SchoolClass.objects.select_related(
			'school', 'level', 'academic_year', 'department', 'specialty', 'cycle', 'cycle_level'
		).all().order_by('name')
		if user.role == User.Role.SUPERADMIN:
			pass
		elif user.school_id is None:
			return SchoolClass.objects.none()
		elif user.role == User.Role.TEACHER:
			qs = qs.filter(teaching_assignments__teacher__user=user).distinct()
		else:
			qs = qs.filter(school_id=user.school_id)
			if user.role == User.Role.SECRETARY:
				try:
					sp = user.secretary_profile
					if not sp.is_general:
						if sp.study_cycle_id:
							qs = qs.filter(cycle_id=sp.study_cycle_id)
						elif sp.school_cycle:
							qs = qs.filter(level__school_cycle=sp.school_cycle)
						elif sp.department_id:
							qs = qs.filter(department_id=sp.department_id)
						elif sp.specialty_id:
							qs = qs.filter(specialty_id=sp.specialty_id)
				except Exception:
					pass

		params = self.request.query_params
		level_id = params.get('level_id')
		department_id = params.get('department_id')
		specialty_id = params.get('specialty_id')
		cycle_id = params.get('cycle_id')
		cycle_level_id = params.get('cycle_level_id')
		school_cycle = params.get('school_cycle')
		is_active = params.get('is_active')

		if level_id:
			qs = qs.filter(level_id=level_id)
		if department_id:
			qs = qs.filter(department_id=department_id)
		if specialty_id:
			qs = qs.filter(specialty_id=specialty_id)
		if cycle_id:
			qs = qs.filter(cycle_id=cycle_id)
		if cycle_level_id:
			qs = qs.filter(cycle_level_id=cycle_level_id)
		if school_cycle:
			qs = qs.filter(level__school_cycle=school_cycle)
		if is_active is not None:
			qs = qs.filter(is_active=is_active.lower() in {'true', '1', 'yes'})

		return qs

	def perform_create(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can create classes.')
		super().perform_create(serializer)

	def perform_update(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can update classes.')
		super().perform_update(serializer)

	def perform_destroy(self, instance):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can delete classes.')
		super().perform_destroy(instance)

	@action(detail=False, methods=['get'], url_path='form-options')
	def form_options(self, request):
		if not _is_in_roles(request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY, User.Role.SUPERVISOR):
			return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

		school_id = request.query_params.get('school_id')
		if request.user.role == User.Role.SUPERADMIN:
			if not school_id:
				return Response({'detail': 'school_id is required for superadmin.'}, status=status.HTTP_400_BAD_REQUEST)
			try:
				school = School.objects.get(id=school_id)
			except School.DoesNotExist:
				return Response({'detail': 'School not found.'}, status=status.HTTP_404_NOT_FOUND)
		else:
			if request.user.school_id is None:
				return Response({'detail': 'User is not linked to a school.'}, status=status.HTTP_400_BAD_REQUEST)
			school = School.objects.get(id=request.user.school_id)

		if school.school_type == School.SchoolType.SCHOOL:
			selected_cycle = request.query_params.get('cycle_id')
			selected_cycle_level = request.query_params.get('cycle_level_id')

			cycles_qs = StudyCycle.objects.filter(institution_type='school').order_by('order', 'name')
			cycle_levels_qs = CycleLevel.objects.all().order_by('order', 'id')
			if selected_cycle:
				cycle_levels_qs = cycle_levels_qs.filter(cycle_id=selected_cycle)

			return Response(
				{
					'school_type': School.SchoolType.SCHOOL,
					'school_id': school.id,
					'cycles': StudyCycleSerializer(cycles_qs, many=True).data,
					'cycle_levels': CycleLevelSerializer(cycle_levels_qs, many=True).data,
				},
				status=status.HTTP_200_OK,
			)

		selected_department = request.query_params.get('department_id')
		selected_cycle = request.query_params.get('cycle_id')

		departments_qs = UniversityDepartment.objects.filter(university_id=school.id).order_by('name')
		specialties_qs = DepartmentSpecialty.objects.filter(department__university_id=school.id).order_by('name')
		if selected_department:
			specialties_qs = specialties_qs.filter(department_id=selected_department)

		cycles_qs = StudyCycle.objects.filter(institution_type='university').order_by('order', 'name')
		cycle_levels_qs = CycleLevel.objects.all().order_by('order', 'id')
		if selected_cycle:
			cycle_levels_qs = cycle_levels_qs.filter(cycle_id=selected_cycle)

		return Response(
			{
				'school_type': School.SchoolType.UNIVERSITY,
				'school_id': school.id,
				'departments': UniversityDepartmentSerializer(departments_qs, many=True).data,
				'specialties': DepartmentSpecialtySerializer(specialties_qs, many=True).data,
				'cycles': StudyCycleSerializer(cycles_qs, many=True).data,
				'cycle_levels': CycleLevelSerializer(cycle_levels_qs, many=True).data,
			},
			status=status.HTTP_200_OK,
		)


class StudentViewSet(ActivityLogMixin, viewsets.ModelViewSet):
	serializer_class = StudentSerializer
	permission_classes = [IsAuthenticated]
	log_target_type = 'student'
	log_target_name_field = 'full_name'

	def get_queryset(self):
		user = self.request.user
		qs = Student.objects.select_related(
			'school', 'parent__user', 'current_class__level', 'academic_year', 'specialty'
		).all().order_by('-created_at')
		if user.role == User.Role.SUPERADMIN:
			pass
		elif user.role == User.Role.PARENT:
			return qs.filter(parent__user=user)
		elif user.school_id is None:
			return Student.objects.none()
		else:
			qs = qs.filter(school_id=user.school_id)
			if user.role == User.Role.SECRETARY:
				try:
					sp = user.secretary_profile
					if not sp.is_general:
						if sp.study_cycle_id:
							qs = qs.filter(current_class__cycle_id=sp.study_cycle_id)
						elif sp.school_cycle:
							qs = qs.filter(current_class__level__school_cycle=sp.school_cycle)
						elif sp.department_id:
							qs = qs.filter(current_class__department_id=sp.department_id)
						elif sp.specialty_id:
							qs = qs.filter(specialty_id=sp.specialty_id)
				except Exception:
					pass

		params = self.request.query_params
		search = params.get('search')
		class_id = params.get('class_id')
		level_id = params.get('level_id')
		school_cycle = params.get('school_cycle')
		cycle_id = params.get('cycle_id')
		cycle_level_id = params.get('cycle_level_id')
		department_id = params.get('department_id')
		specialty_id = params.get('specialty_id')
		academic_year_id = params.get('academic_year_id')
		status_filter = params.get('status')

		if search:
			qs = qs.filter(
				Q(full_name__icontains=search) |
				Q(registration_number__icontains=search) |
				Q(call_number__icontains=search)
			)
		if class_id:
			qs = qs.filter(current_class_id=class_id)
		if level_id:
			qs = qs.filter(current_class__level_id=level_id)
		if school_cycle:
			qs = qs.filter(current_class__level__school_cycle=school_cycle)
		if cycle_id:
			qs = qs.filter(current_class__cycle_id=cycle_id)
		if cycle_level_id:
			qs = qs.filter(current_class__cycle_level_id=cycle_level_id)
		if department_id:
			qs = qs.filter(current_class__department_id=department_id)
		if specialty_id:
			qs = qs.filter(specialty_id=specialty_id)
		if academic_year_id:
			qs = qs.filter(academic_year_id=academic_year_id)
		if status_filter:
			qs = qs.filter(status=status_filter)

		return qs

	def _check_secretary_class_scope(self, school_class):
		user = self.request.user
		if user.role != User.Role.SECRETARY:
			return
		try:
			sp = user.secretary_profile
			if sp.is_general:
				return
			scope_filter = sp.get_class_scope_filter()
			if scope_filter and not SchoolClass.objects.filter(pk=school_class.pk, **scope_filter).exists():
				raise PermissionDenied('Cette classe ne fait pas partie de votre périmètre.')
		except PermissionDenied:
			raise
		except Exception:
			pass

	def perform_create(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can create students.')
		school_class = serializer.validated_data.get('current_class')
		if school_class:
			self._check_secretary_class_scope(school_class)
		super().perform_create(serializer)

	def perform_update(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can update students.')
		school_class = serializer.validated_data.get('current_class')
		if school_class:
			self._check_secretary_class_scope(school_class)
		super().perform_update(serializer)

	def perform_destroy(self, instance):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can delete students.')
		parent = instance.parent
		school = instance.school
		super().perform_destroy(instance)
		if school.school_type == School.SchoolType.UNIVERSITY:
			if not parent.students.exists():
				parent.user.delete()

	@action(detail=False, methods=['post'], url_path='promote')
	def promote(self, request):
		if not _is_in_roles(request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can promote students.')

		current_year_id = request.data.get('current_academic_year_id')
		new_year_id = request.data.get('new_academic_year_id')
		class_id = request.data.get('class_id')

		if not current_year_id or not new_year_id:
			return Response(
				{'detail': 'current_academic_year_id et new_academic_year_id sont requis.'},
				status=status.HTTP_400_BAD_REQUEST,
			)

		try:
			new_year = AcademicYear.objects.get(pk=new_year_id)
		except AcademicYear.DoesNotExist:
			return Response({'detail': 'Nouvelle année scolaire introuvable.'}, status=status.HTTP_404_NOT_FOUND)

		students = Student.objects.filter(
			academic_year_id=current_year_id,
			status=Student.Status.ACTIVE,
			is_active=True,
		).select_related('current_class__level', 'current_class__cycle_level', 'school')

		if request.user.role != User.Role.SUPERADMIN:
			students = students.filter(school_id=request.user.school_id)
		if class_id:
			students = students.filter(current_class_id=class_id)

		from django.db import transaction
		from django.db.models import Max as DMax
		from operations.models import ReportCard, UniversityReportCard

		promoted, redoubling, graduated, no_card, no_class = [], [], [], [], []

		with transaction.atomic():
			for student in students:
				current_level = student.current_class.level

				if student.student_type == Student.StudentType.UNIVERSITY_STUDENT:
					last_card = UniversityReportCard.objects.filter(
						student=student,
						academic_year_id=current_year_id,
						is_complete=True,
					).order_by('-period__order').first()
				else:
					last_card = ReportCard.objects.filter(
						student=student,
						academic_year_id=current_year_id,
						is_complete=True,
					).order_by('-period__order').first()

				if not last_card:
					no_card.append({'id': student.id, 'name': student.full_name})
					continue

				is_validated = last_card.status == 'valid'

				if is_validated:
					target_level = Level.objects.filter(
						school_cycle=current_level.school_cycle,
						order=current_level.order + 1,
					).first()
					if not target_level:
						student.status = Student.Status.GRADUATED
						student.is_active = False
						student.save(update_fields=['status', 'is_active'])
						graduated.append({'id': student.id, 'name': student.full_name})
						continue
				else:
					target_level = current_level

				next_class = SchoolClass.objects.filter(
					school=student.school,
					level=target_level,
					academic_year=new_year,
					is_active=True,
				).first()

				if not next_class:
					no_class.append({
						'id': student.id,
						'name': student.full_name,
						'missing_level': target_level.name,
					})
					continue

				last_call = (
					Student.objects.filter(
						current_class=next_class,
						academic_year=new_year,
						call_number__isnull=False,
					).aggregate(last=DMax('call_number'))['last'] or 0
				)
				student.current_class = next_class
				student.academic_year = new_year
				student.call_number = last_call + 1
				student.save(update_fields=['current_class', 'academic_year', 'call_number'])

				if is_validated:
					promoted.append({'id': student.id, 'name': student.full_name, 'new_level': target_level.name})
				else:
					redoubling.append({'id': student.id, 'name': student.full_name, 'level': target_level.name})

		return Response({
			'summary': {
				'promoted': len(promoted),
				'redoubling': len(redoubling),
				'graduated': len(graduated),
				'no_report_card': len(no_card),
				'no_class_found': len(no_class),
			},
			'promoted': promoted,
			'redoubling': redoubling,
			'graduated': graduated,
			'no_report_card': no_card,
			'no_class_found': no_class,
		}, status=status.HTTP_200_OK)

	@action(detail=False, methods=['get'], url_path='form-options')
	def form_options(self, request):
		if not _is_in_roles(request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY, User.Role.SUPERVISOR):
			return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

		school_id = request.query_params.get('school_id')
		if request.user.role == User.Role.SUPERADMIN:
			if not school_id:
				return Response({'detail': 'school_id is required for superadmin.'}, status=status.HTTP_400_BAD_REQUEST)
			try:
				school = School.objects.get(id=school_id)
			except School.DoesNotExist:
				return Response({'detail': 'School not found.'}, status=status.HTTP_404_NOT_FOUND)
		else:
			if request.user.school_id is None:
				return Response({'detail': 'User is not linked to a school.'}, status=status.HTTP_400_BAD_REQUEST)
			school = School.objects.get(id=request.user.school_id)

		academic_years_qs = AcademicYear.objects.filter(school=school).order_by('-is_active', '-start_date')

		if school.school_type == School.SchoolType.UNIVERSITY:
			selected_department = request.query_params.get('department_id')
			selected_specialty = request.query_params.get('specialty_id')
			selected_cycle = request.query_params.get('cycle_id')
			selected_cycle_level = request.query_params.get('cycle_level_id')

			departments_qs = UniversityDepartment.objects.filter(university_id=school.id).order_by('name')
			specialties_qs = DepartmentSpecialty.objects.filter(department__university_id=school.id).order_by('name')
			if selected_department:
				specialties_qs = specialties_qs.filter(department_id=selected_department)

			cycles_qs = StudyCycle.objects.all().order_by('name')
			cycle_levels_qs = CycleLevel.objects.all().order_by('order', 'id')
			if selected_cycle:
				cycle_levels_qs = cycle_levels_qs.filter(cycle_id=selected_cycle)

			classes_qs = SchoolClass.objects.filter(school=school).order_by('name')
			if selected_department:
				classes_qs = classes_qs.filter(department_id=selected_department)
			if selected_specialty:
				classes_qs = classes_qs.filter(specialty_id=selected_specialty)
			if selected_cycle:
				classes_qs = classes_qs.filter(cycle_id=selected_cycle)
			if selected_cycle_level:
				classes_qs = classes_qs.filter(cycle_level_id=selected_cycle_level)

			return Response(
				{
					'school_type': School.SchoolType.UNIVERSITY,
					'school_id': school.id,
					'departments': UniversityDepartmentSerializer(departments_qs, many=True).data,
					'specialties': DepartmentSpecialtySerializer(specialties_qs, many=True).data,
					'cycles': StudyCycleSerializer(cycles_qs, many=True).data,
					'cycle_levels': CycleLevelSerializer(cycle_levels_qs, many=True).data,
					'classes': ClassSerializer(classes_qs, many=True).data,
					'academic_years': AcademicYearSerializer(academic_years_qs, many=True).data,
				},
				status=status.HTTP_200_OK,
			)

		selected_cycle = request.query_params.get('cycle_id')
		selected_cycle_level = request.query_params.get('cycle_level_id')

		cycles_qs = StudyCycle.objects.filter(institution_type='school').order_by('order', 'name')
		cycle_levels_qs = CycleLevel.objects.all().order_by('order', 'id')
		if selected_cycle:
			cycle_levels_qs = cycle_levels_qs.filter(cycle_id=selected_cycle)

		classes_qs = SchoolClass.objects.filter(school=school)
		if selected_cycle:
			classes_qs = classes_qs.filter(cycle_id=selected_cycle)
		if selected_cycle_level:
			classes_qs = classes_qs.filter(cycle_level_id=selected_cycle_level)

		return Response(
			{
				'school_type': school.school_type,
				'school_id': school.id,
				'cycles': StudyCycleSerializer(cycles_qs, many=True).data,
				'cycle_levels': CycleLevelSerializer(cycle_levels_qs, many=True).data,
				'classes': ClassSerializer(classes_qs.order_by('name'), many=True).data,
				'academic_years': AcademicYearSerializer(academic_years_qs, many=True).data,
			},
			status=status.HTTP_200_OK,
		)

	@action(detail=False, methods=['get'], url_path='autocomplete')
	def autocomplete(self, request):
		if not _is_in_roles(request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY, User.Role.SUPERVISOR):
			return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

		search = request.query_params.get('search', '').strip()
		class_id = request.query_params.get('class_id')

		if not search:
			return Response([])

		qs = Student.objects.select_related('current_class').filter(is_active=True)

		if request.user.role == User.Role.SUPERADMIN:
			school_id = request.query_params.get('school_id')
			if school_id:
				qs = qs.filter(school_id=school_id)
		else:
			if request.user.school_id is None:
				return Response([])
			qs = qs.filter(school_id=request.user.school_id)

		if class_id:
			qs = qs.filter(current_class_id=class_id)

		qs = qs.filter(
			Q(full_name__icontains=search) |
			Q(call_number__icontains=search) |
			Q(registration_number__icontains=search)
		).order_by('full_name')[:20]

		results = []
		for student in qs:
			results.append({
				'id': student.id,
				'full_name': student.full_name,
				'call_number': student.call_number,
				'registration_number': student.registration_number,
				'class_id': student.current_class_id,
				'class_name': student.current_class.name,
			})

		return Response(results)

	@action(detail=False, methods=['get'], url_path='parent-dashboard')
	def parent_dashboard(self, request):
		"""
		Endpoint consolidé pour le dashboard parent.
		Retourne en un seul appel :
		- La liste des enfants avec leurs moyennes par période
		- Absences du jour par enfant
		- Nombre d'incidents par enfant
		- Nombre de notifications non lues (toutes)
		"""
		if request.user.role != User.Role.PARENT:
			return Response({'detail': 'Only parent account can access this endpoint.'}, status=status.HTTP_403_FORBIDDEN)

		from django.utils import timezone
		from operations.models import Absence, Incident, ReportCard, UniversityReportCard
		from notifications.models import EventNotification

		today = timezone.localdate()

		students = list(Student.objects.select_related(
			'school',
			'current_class',
			'current_class__level',
			'current_class__cycle_level',
			'academic_year',
		).filter(parent__user=request.user).order_by('full_name'))

		unread_notifications = EventNotification.objects.filter(
			recipient=request.user, is_read=False
		).count()

		children_data = []
		for student in students:
			is_university = student.school.school_type == School.SchoolType.UNIVERSITY

			# Absences du jour
			absences_today = Absence.objects.filter(student=student, date=today).count()

			# Nombre d'incidents
			incidents_count = Incident.objects.filter(student=student).count()

			# Moyennes par période
			period_averages = []
			if is_university:
				for rc in UniversityReportCard.objects.filter(
					student=student,
					academic_year=student.academic_year,
					is_complete=True,
				).select_related('period').order_by('period__order'):
					period_averages.append({
						'period_id': rc.period_id,
						'period_name': rc.period.name,
						'academic_year_id': rc.academic_year_id,
						'general_average': str(rc.general_average) if rc.general_average is not None else None,
						'rank': rc.rank,
						'class_size': rc.class_size,
					})
			else:
				for rc in ReportCard.objects.filter(
					student=student,
					academic_year=student.academic_year,
					is_complete=True,
				).select_related('period').order_by('period__order'):
					period_averages.append({
						'period_id': rc.period_id,
						'period_name': rc.period.name,
						'academic_year_id': rc.academic_year_id,
						'general_average': str(rc.general_average),
						'rank': rc.rank,
						'class_size': rc.class_size,
					})

			children_data.append({
				'id': student.id,
				'full_name': student.full_name,
				'school_type': student.school.school_type,
				'academic_year_id': student.academic_year_id,
				'academic_year_name': student.academic_year.name,
				'class_name': student.current_class.name,
				'level_name': student.current_class.level.name,
				'school_cycle': student.current_class.level.school_cycle,
				'absences_today': absences_today,
				'incidents_count': incidents_count,
				'period_averages': period_averages,
			})

		return Response({
			'children_count': len(students),
			'unread_notifications': unread_notifications,
			'children': children_data,
		}, status=status.HTTP_200_OK)

	@action(detail=False, methods=['get'], url_path='find-parent-by-phone')
	def find_parent_by_phone(self, request):
		from accounts.models import ParentProfile
		from accounts.phone_validators import validate_mauritanian_phone

		if not _is_in_roles(request.user, User.Role.SECRETARY, User.Role.DIRECTOR, User.Role.SUPERADMIN):
			return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

		phone = request.query_params.get('phone', '').strip()
		if not phone:
			return Response({'detail': 'phone est requis.'}, status=status.HTTP_400_BAD_REQUEST)

		try:
			normalized_phone = validate_mauritanian_phone(phone)
		except Exception as exc:
			return Response({'phone': [str(exc)]}, status=status.HTTP_400_BAD_REQUEST)

		school_id = request.user.school_id if request.user.role != User.Role.SUPERADMIN else request.query_params.get('school_id')
		qs = ParentProfile.objects.select_related('user').filter(user__phone=normalized_phone)
		if school_id:
			qs = qs.filter(school_id=school_id)
		parent = qs.first()
		if not parent:
			return Response({'detail': 'Aucun parent trouvé avec ce numéro.'}, status=status.HTTP_404_NOT_FOUND)

		return Response({
			'id': parent.id,
			'full_name': parent.user.full_name,
			'phone': parent.user.phone,
		})

	@action(detail=False, methods=['get'], url_path='my-children')
	def my_children(self, request):
		if request.user.role != User.Role.PARENT:
			return Response({'detail': 'Only parent/student account can access this endpoint.'}, status=status.HTTP_403_FORBIDDEN)

		students = Student.objects.select_related(
			'school',
			'current_class',
			'current_class__level',
			'current_class__department',
			'current_class__specialty',
			'current_class__cycle',
			'current_class__cycle_level',
		).filter(parent__user=request.user).order_by('full_name')

		return Response(
			[
				{
					'id': student.id,
					'full_name': student.full_name,
					'student_type': student.student_type,
					'registration_number': student.registration_number,
					'call_number': student.call_number,
					'school_id': student.school_id,
					'school_type': student.school.school_type,
					'class_id': student.current_class_id,
					'class_name': student.current_class.name,
					'level_name': student.current_class.level.name,
					'school_cycle': student.current_class.level.school_cycle,
					'department': student.current_class.department.name if student.current_class.department else None,
					'specialty': student.current_class.specialty.name if student.current_class.specialty else None,
					'cycle': student.current_class.cycle.name if student.current_class.cycle else None,
					'cycle_level': student.current_class.cycle_level.name if student.current_class.cycle_level else None,
				}
				for student in students
			],
			status=status.HTTP_200_OK,
		)

	@action(detail=False, methods=['get'], url_path='my-child-profile')
	def my_child_profile(self, request):
		if request.user.role != User.Role.PARENT:
			return Response({'detail': 'Only parent/student account can access this endpoint.'}, status=status.HTTP_403_FORBIDDEN)

		students = Student.objects.select_related(
			'school',
			'academic_year',
			'current_class',
			'current_class__level',
			'current_class__department',
			'current_class__specialty',
			'current_class__cycle',
			'current_class__cycle_level',
		).filter(parent__user=request.user).order_by('full_name')

		if not students.exists():
			return Response({'detail': 'No student linked to this account.'}, status=status.HTTP_404_NOT_FOUND)

		student_id = request.query_params.get('student_id')
		selected = students.first()
		if student_id:
			selected = students.filter(pk=student_id).first()
			if selected is None:
				return Response({'detail': 'Selected student not found for this account.'}, status=status.HTTP_404_NOT_FOUND)

		return Response(
			{
				'active_student': {
					'id': selected.id,
					'full_name': selected.full_name,
					'gender': selected.gender,
					'birth_date': selected.birth_date,
					'student_type': selected.student_type,
					'registration_number': selected.registration_number,
					'call_number': selected.call_number,
					'class_id': selected.current_class_id,
					'class_name': selected.current_class.name,
					'level_name': selected.current_class.level.name,
					'school_cycle': selected.current_class.level.school_cycle,
					'department': selected.current_class.department.name if selected.current_class.department else None,
					'specialty': selected.current_class.specialty.name if selected.current_class.specialty else None,
					'cycle': selected.current_class.cycle.name if selected.current_class.cycle else None,
					'cycle_level': selected.current_class.cycle_level.name if selected.current_class.cycle_level else None,
					'academic_year_id': selected.academic_year_id,
					'academic_year': selected.academic_year.name,
				},
				'children_count': students.count(),
				'is_university_self_account': selected.school.school_type == School.SchoolType.UNIVERSITY and students.count() == 1,
			},
			status=status.HTTP_200_OK,
		)


class TeachingAssignmentViewSet(ActivityLogMixin, viewsets.ModelViewSet):
	serializer_class = TeachingAssignmentSerializer
	permission_classes = [IsAuthenticated]
	log_target_type = 'teaching_assignment'
	log_target_name_field = 'teacher_full_name'

	def get_queryset(self):
		user = self.request.user
		qs = TeachingAssignment.objects.select_related(
			'teacher', 'teacher__user',
			'school_class', 'school_class__department', 'school_class__specialty',
			'school_class__cycle', 'school_class__cycle_level',
			'subject', 'structured_subject', 'structured_subject__period', 'academic_year',
		).all()
		if user.role == User.Role.SUPERADMIN:
			pass
		elif user.role == User.Role.TEACHER:
			return qs.filter(teacher__user=user)
		elif user.school_id is None:
			return TeachingAssignment.objects.none()
		else:
			qs = qs.filter(school_class__school_id=user.school_id)
			if user.role == User.Role.SECRETARY:
				try:
					sp = user.secretary_profile
					if not sp.is_general:
						if sp.study_cycle_id:
							qs = qs.filter(school_class__cycle_id=sp.study_cycle_id)
						elif sp.school_cycle:
							qs = qs.filter(school_class__level__school_cycle=sp.school_cycle)
						elif sp.department_id:
							qs = qs.filter(school_class__department_id=sp.department_id)
						elif sp.specialty_id:
							qs = qs.filter(school_class__specialty_id=sp.specialty_id)
				except Exception:
					pass

		params = self.request.query_params
		school_cycle = params.get('school_cycle')
		department_id = params.get('department_id')
		specialty_id = params.get('specialty_id')
		if school_cycle:
			qs = qs.filter(school_class__level__school_cycle=school_cycle)
		if department_id:
			qs = qs.filter(school_class__department_id=department_id)
		if specialty_id:
			qs = qs.filter(school_class__specialty_id=specialty_id)
		return qs

	def perform_create(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can assign teachers.')
		super().perform_create(serializer)

	def perform_update(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can update assignments.')
		super().perform_update(serializer)

	def perform_destroy(self, instance):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can delete assignments.')
		super().perform_destroy(instance)

	@action(detail=False, methods=['get'], url_path='find-teacher-by-phone')
	def find_teacher_by_phone(self, request):
		if not _is_in_roles(request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY, User.Role.SUPERVISOR):
			return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

		phone = request.query_params.get('phone')
		if not phone:
			return Response({'detail': 'phone is required.'}, status=status.HTTP_400_BAD_REQUEST)

		try:
			normalized_phone = validate_mauritanian_phone(phone)
		except Exception as exc:
			return Response({'phone': [str(exc)]}, status=status.HTTP_400_BAD_REQUEST)

		school_id = request.query_params.get('school_id')
		if request.user.role == User.Role.SUPERADMIN:
			if not school_id:
				return Response({'detail': 'school_id is required for superadmin.'}, status=status.HTTP_400_BAD_REQUEST)
			try:
				school = School.objects.get(id=school_id)
			except School.DoesNotExist:
				return Response({'detail': 'School not found.'}, status=status.HTTP_404_NOT_FOUND)
		else:
			if request.user.school_id is None:
				return Response({'detail': 'User is not linked to a school.'}, status=status.HTTP_400_BAD_REQUEST)
			school = School.objects.get(id=request.user.school_id)

		teacher_profile = TeacherProfile.objects.select_related('user').filter(user__phone=normalized_phone).first()
		if not teacher_profile:
			return Response({'detail': 'Teacher not found.'}, status=status.HTTP_404_NOT_FOUND)

		if teacher_profile.school_id != school.id:
			return Response({'detail': 'Teacher not found in this school.'}, status=status.HTTP_404_NOT_FOUND)

		assignments = (
			TeachingAssignment.objects.select_related('school_class', 'subject', 'structured_subject', 'academic_year')
			.filter(teacher=teacher_profile, school_class__school_id=school.id)
			.order_by('school_class__name')
		)

		return Response(
			{
				'teacher': {
					'id': teacher_profile.id,
					'user_id': teacher_profile.user_id,
					'full_name': teacher_profile.user.full_name,
					'phone': teacher_profile.user.phone,
				},
				'assignments': [
					{
						'id': assignment.id,
						'school_class': {
							'id': assignment.school_class_id,
							'name': assignment.school_class.name,
						},
						'subject': {
							'id': assignment.subject_id,
							'name': assignment.subject.name,
						} if assignment.subject_id else None,
						'structured_subject': {
							'id': assignment.structured_subject_id,
							'name': assignment.structured_subject.name,
						} if assignment.structured_subject_id else None,
						'academic_year': {
							'id': assignment.academic_year_id,
							'name': assignment.academic_year.name,
						},
					}
					for assignment in assignments
				],
			},
			status=status.HTTP_200_OK,
		)

	@action(detail=False, methods=['get'], url_path='form-options')
	def form_options(self, request):
		if not _is_in_roles(request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY, User.Role.SUPERVISOR):
			return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

		school_id = request.query_params.get('school_id')
		if request.user.role == User.Role.SUPERADMIN:
			if not school_id:
				return Response({'detail': 'school_id is required for superadmin.'}, status=status.HTTP_400_BAD_REQUEST)
			try:
				school = School.objects.get(id=school_id)
			except School.DoesNotExist:
				return Response({'detail': 'School not found.'}, status=status.HTTP_404_NOT_FOUND)
		else:
			if request.user.school_id is None:
				return Response({'detail': 'User is not linked to a school.'}, status=status.HTTP_400_BAD_REQUEST)
			school = School.objects.get(id=request.user.school_id)

		subjects_qs = Subject.objects.filter(is_active=True).order_by('name')
		academic_years_qs = AcademicYear.objects.filter(school=school).order_by('-is_active', '-start_date')

		if school.school_type == School.SchoolType.UNIVERSITY:
			selected_department = request.query_params.get('department_id')
			selected_specialty = request.query_params.get('specialty_id')
			selected_cycle = request.query_params.get('cycle_id')
			selected_cycle_level = request.query_params.get('cycle_level_id')
			selected_period = request.query_params.get('period_id')
			selected_module = request.query_params.get('module_id')

			departments_qs = UniversityDepartment.objects.filter(university_id=school.id).order_by('name')
			specialties_qs = DepartmentSpecialty.objects.filter(department__university_id=school.id).order_by('name')
			if selected_department:
				specialties_qs = specialties_qs.filter(department_id=selected_department)

			cycles_qs = StudyCycle.objects.filter(institution_type='university').order_by('order', 'name')
			cycle_levels_qs = CycleLevel.objects.all().order_by('order', 'id')
			if selected_cycle:
				cycle_levels_qs = cycle_levels_qs.filter(cycle_id=selected_cycle)

			periods_qs = LevelPeriod.objects.all().order_by('order', 'id')
			if selected_cycle_level:
				periods_qs = periods_qs.filter(level_id=selected_cycle_level)

			classes_qs = SchoolClass.objects.filter(school=school).order_by('name')
			if selected_department:
				classes_qs = classes_qs.filter(department_id=selected_department)
			if selected_specialty:
				classes_qs = classes_qs.filter(specialty_id=selected_specialty)
			if selected_cycle:
				classes_qs = classes_qs.filter(cycle_id=selected_cycle)
			if selected_cycle_level:
				classes_qs = classes_qs.filter(cycle_level_id=selected_cycle_level)

			modules_qs = AcademicModule.objects.filter(
				specialty__department__university_id=school.id
			).order_by('name')
			if selected_specialty:
				modules_qs = modules_qs.filter(specialty_id=selected_specialty)
			if selected_cycle_level:
				modules_qs = modules_qs.filter(level_id=selected_cycle_level)
			if selected_period:
				modules_qs = modules_qs.filter(period_id=selected_period)

			structured_subjects_qs = StructuredSubject.objects.filter(
				university=school, is_active=True
			).order_by('name')
			if selected_department:
				structured_subjects_qs = structured_subjects_qs.filter(department_id=selected_department)
			if selected_specialty:
				structured_subjects_qs = structured_subjects_qs.filter(specialty_id=selected_specialty)
			if selected_cycle:
				structured_subjects_qs = structured_subjects_qs.filter(cycle_id=selected_cycle)
			if selected_cycle_level:
				structured_subjects_qs = structured_subjects_qs.filter(level_id=selected_cycle_level)
			if selected_period:
				structured_subjects_qs = structured_subjects_qs.filter(period_id=selected_period)
			if selected_module:
				structured_subjects_qs = structured_subjects_qs.filter(module_id=selected_module)

			return Response(
				{
					'school_type': School.SchoolType.UNIVERSITY,
					'school_id': school.id,
					'departments': UniversityDepartmentSerializer(departments_qs, many=True).data,
					'specialties': DepartmentSpecialtySerializer(specialties_qs, many=True).data,
					'cycles': StudyCycleSerializer(cycles_qs, many=True).data,
					'cycle_levels': CycleLevelSerializer(cycle_levels_qs, many=True).data,
					'periods': LevelPeriodSerializer(periods_qs, many=True).data,
					'classes': ClassSerializer(classes_qs, many=True).data,
					'modules': AcademicModuleSerializer(modules_qs, many=True).data,
					'structured_subjects': StructuredSubjectSerializer(structured_subjects_qs, many=True).data,
					'academic_years': AcademicYearSerializer(academic_years_qs, many=True).data,
				},
				status=status.HTTP_200_OK,
			)

		selected_cycle = request.query_params.get('cycle_id')
		selected_cycle_level = request.query_params.get('cycle_level_id')

		cycles_qs = StudyCycle.objects.filter(institution_type='school').order_by('order', 'name')
		cycle_levels_qs = CycleLevel.objects.all().order_by('order', 'id')
		if selected_cycle:
			cycle_levels_qs = cycle_levels_qs.filter(cycle_id=selected_cycle)

		classes_qs = SchoolClass.objects.filter(school=school).order_by('name')
		if selected_cycle:
			classes_qs = classes_qs.filter(cycle_id=selected_cycle)
		if selected_cycle_level:
			classes_qs = classes_qs.filter(cycle_level_id=selected_cycle_level)

		structured_subjects_qs = StructuredSubject.objects.filter(
			mode=StructuredSubject.StructureMode.SCHOOL, is_active=True
		).order_by('name')
		if selected_cycle:
			structured_subjects_qs = structured_subjects_qs.filter(cycle_id=selected_cycle)
		if selected_cycle_level:
			structured_subjects_qs = structured_subjects_qs.filter(level_id=selected_cycle_level)

		return Response(
			{
				'school_type': school.school_type,
				'school_id': school.id,
				'cycles': StudyCycleSerializer(cycles_qs, many=True).data,
				'cycle_levels': CycleLevelSerializer(cycle_levels_qs, many=True).data,
				'classes': ClassSerializer(classes_qs, many=True).data,
				'structured_subjects': StructuredSubjectSerializer(structured_subjects_qs, many=True).data,
				'academic_years': AcademicYearSerializer(academic_years_qs, many=True).data,
			},
			status=status.HTTP_200_OK,
		)


class SuperAdminOnlyWriteMixin:
	def perform_create(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN):
			raise PermissionDenied('Only superadmin can manage this resource.')
		serializer.save()

	def perform_update(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN):
			raise PermissionDenied('Only superadmin can manage this resource.')
		serializer.save()

	def perform_destroy(self, instance):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN):
			raise PermissionDenied('Only superadmin can manage this resource.')
		instance.delete()


class StudyCycleViewSet(SuperAdminOnlyWriteMixin, viewsets.ModelViewSet):
	serializer_class = StudyCycleSerializer
	permission_classes = [IsAuthenticated]

	ALLOWED_ROLES = {
		User.Role.SUPERADMIN, User.Role.DIRECTOR,
		User.Role.SECRETARY, User.Role.TEACHER, User.Role.SUPERVISOR,
	}

	def get_queryset(self):
		user = self.request.user
		if user.role not in self.ALLOWED_ROLES:
			return StudyCycle.objects.none()
		if user.role == User.Role.SUPERADMIN:
			return StudyCycle.objects.all().order_by('name')
		if user.school_id is None:
			return StudyCycle.objects.none()
		qs = StudyCycle.objects.filter(
			classes__school_id=user.school_id
		).distinct()
		if user.role == User.Role.SECRETARY:
			try:
				sp = user.secretary_profile
				if not sp.is_general and sp.study_cycle_id:
					qs = qs.filter(id=sp.study_cycle_id)
			except Exception:
				pass
		return qs.order_by('name')

	@action(detail=True, methods=['get'], url_path='impact')
	def impact(self, request, pk=None):
		cycle = self.get_object()
		levels_count = cycle.cycle_levels.count()
		classes_count = SchoolClass.objects.filter(cycle=cycle).count()
		subjects_count = StructuredSubject.objects.filter(cycle=cycle).count()
		students_count = Student.objects.filter(current_class__cycle=cycle, is_active=True).count()
		return Response({
			'levels': levels_count,
			'classes': classes_count,
			'structured_subjects': subjects_count,
			'students': students_count,
		})

	def destroy(self, request, *args, **kwargs):
		cycle = self.get_object()
		force = request.query_params.get('force', '').lower() in {'true', '1'}
		levels_count = cycle.cycle_levels.count()
		classes_count = SchoolClass.objects.filter(cycle=cycle).count()
		subjects_count = StructuredSubject.objects.filter(cycle=cycle).count()
		students_count = Student.objects.filter(current_class__cycle=cycle, is_active=True).count()
		has_impact = any([levels_count, classes_count, subjects_count, students_count])
		if has_impact and not force:
			return Response({
				'detail': 'Cet élément a des données liées. Utilisez ?force=true pour forcer la suppression.',
				'impact': {
					'levels': levels_count,
					'classes': classes_count,
					'structured_subjects': subjects_count,
					'students': students_count,
				},
			}, status=status.HTTP_409_CONFLICT)
		StructuredSubject.objects.filter(cycle=cycle).delete()
		SchoolClass.objects.filter(cycle=cycle).delete()
		cycle.delete()
		return Response(status=status.HTTP_204_NO_CONTENT)


class CycleLevelViewSet(SuperAdminOnlyWriteMixin, viewsets.ModelViewSet):
	serializer_class = CycleLevelSerializer
	permission_classes = [IsAuthenticated, IsSuperAdmin]

	def get_queryset(self):
		return CycleLevel.objects.select_related('cycle').all().order_by('cycle_id', 'order', 'id')

	@action(detail=True, methods=['get'], url_path='impact')
	def impact(self, request, pk=None):
		level = self.get_object()
		periods_count = level.periods.count()
		classes_count = SchoolClass.objects.filter(cycle_level=level).count()
		subjects_count = StructuredSubject.objects.filter(level=level).count()
		modules_count = AcademicModule.objects.filter(level=level).count()
		students_count = Student.objects.filter(current_class__cycle_level=level, is_active=True).count()
		return Response({
			'periods': periods_count,
			'classes': classes_count,
			'structured_subjects': subjects_count,
			'academic_modules': modules_count,
			'students': students_count,
		})

	def destroy(self, request, *args, **kwargs):
		level = self.get_object()
		force = request.query_params.get('force', '').lower() in {'true', '1'}
		periods_count = level.periods.count()
		classes_count = SchoolClass.objects.filter(cycle_level=level).count()
		subjects_count = StructuredSubject.objects.filter(level=level).count()
		modules_count = AcademicModule.objects.filter(level=level).count()
		students_count = Student.objects.filter(current_class__cycle_level=level, is_active=True).count()
		has_impact = any([periods_count, classes_count, subjects_count, modules_count, students_count])
		if has_impact and not force:
			return Response({
				'detail': 'Cet élément a des données liées. Utilisez ?force=true pour forcer la suppression.',
				'impact': {
					'periods': periods_count,
					'classes': classes_count,
					'structured_subjects': subjects_count,
					'academic_modules': modules_count,
					'students': students_count,
				},
			}, status=status.HTTP_409_CONFLICT)
		from operations.models import Grade, ReportCard, ReportCardLine, UniversityReportCard, UniversityReportCardModule

		classes = SchoolClass.objects.filter(cycle_level=level)
		students = Student.objects.filter(current_class__in=classes)

		# 1. Notes
		Grade.objects.filter(Q(student__in=students) | Q(period__level=level)).delete()
		# 2. Bulletins école
		ReportCardLine.objects.filter(report_card__student__in=students).delete()
		ReportCard.objects.filter(student__in=students).delete()
		# 3. Relevés université (modules cascade → lines cascade)
		UniversityReportCardModule.objects.filter(report_card__student__in=students).delete()
		UniversityReportCard.objects.filter(Q(student__in=students) | Q(school_class__in=classes)).delete()
		# 4. Demandes de changement
		ClassChangeRequest.objects.filter(
			Q(student__in=students) | Q(from_class__in=classes) | Q(to_class__in=classes)
		).delete()
		SpecialtyChangeRequest.objects.filter(student__in=students).delete()
		# 5. Élèves
		students.delete()
		# 6. Matières et modules du niveau
		StructuredSubject.objects.filter(level=level).delete()
		AcademicModule.objects.filter(level=level).delete()
		# 7. Classes (TeachingAssignment cascade automatiquement)
		classes.delete()
		# 8. Niveau (LevelPeriod cascade automatiquement)
		level.delete()
		return Response(status=status.HTTP_204_NO_CONTENT)


class LevelPeriodViewSet(SuperAdminOnlyWriteMixin, viewsets.ModelViewSet):
	serializer_class = LevelPeriodSerializer
	permission_classes = [IsAuthenticated, IsSuperAdmin]

	def get_queryset(self):
		return LevelPeriod.objects.select_related('level', 'level__cycle').all().order_by('level_id', 'order', 'id')

	@action(detail=True, methods=['get'], url_path='impact')
	def impact(self, request, pk=None):
		period = self.get_object()
		subjects_count = StructuredSubject.objects.filter(period=period).count()
		modules_count = AcademicModule.objects.filter(period=period).count()
		return Response({
			'structured_subjects': subjects_count,
			'academic_modules': modules_count,
		})

	def destroy(self, request, *args, **kwargs):
		period = self.get_object()
		force = request.query_params.get('force', '').lower() in {'true', '1'}
		subjects_count = StructuredSubject.objects.filter(period=period).count()
		modules_count = AcademicModule.objects.filter(period=period).count()
		has_impact = any([subjects_count, modules_count])
		if has_impact and not force:
			return Response({
				'detail': 'Cet élément a des données liées. Utilisez ?force=true pour forcer la suppression.',
				'impact': {
					'structured_subjects': subjects_count,
					'academic_modules': modules_count,
				},
			}, status=status.HTTP_409_CONFLICT)
		StructuredSubject.objects.filter(period=period).delete()
		AcademicModule.objects.filter(period=period).delete()
		period.delete()
		return Response(status=status.HTTP_204_NO_CONTENT)

	@action(detail=False, methods=['post'], url_path='bootstrap-semesters')
	def bootstrap_semesters(self, request):
		"""Auto-generate S1, S2 (and more if needed) for a level."""
		level_id = request.data.get('level_id')
		num_semesters = request.data.get('count', 2)

		if not level_id or num_semesters < 1:
			return Response(
				{'detail': 'level_id and count (>= 1) are required.'},
				status=status.HTTP_400_BAD_REQUEST,
			)

		try:
			level = CycleLevel.objects.get(id=level_id)
		except CycleLevel.DoesNotExist:
			return Response({'detail': 'Level not found.'}, status=status.HTTP_404_NOT_FOUND)

		created_periods = []
		for i in range(1, num_semesters + 1):
			period, created = LevelPeriod.objects.get_or_create(
				level=level,
				name=f'S{i}',
				defaults={'period_type': LevelPeriod.PeriodType.SEMESTER, 'order': i},
			)
			if created:
				created_periods.append(LevelPeriodSerializer(period).data)

		return Response(
			{
				'level_id': level_id,
				'type': 'semester',
				'created': len(created_periods),
				'periods': created_periods,
			},
			status=status.HTTP_201_CREATED,
		)

	@action(detail=False, methods=['post'], url_path='bootstrap-trimesters')
	def bootstrap_trimesters(self, request):
		"""Auto-generate T1, T2, T3 for a level."""
		level_id = request.data.get('level_id')
		num_trimesters = request.data.get('count', 3)

		if not level_id or num_trimesters < 1:
			return Response(
				{'detail': 'level_id and count (>= 1) are required.'},
				status=status.HTTP_400_BAD_REQUEST,
			)

		try:
			level = CycleLevel.objects.get(id=level_id)
		except CycleLevel.DoesNotExist:
			return Response({'detail': 'Level not found.'}, status=status.HTTP_404_NOT_FOUND)

		created_periods = []
		for i in range(1, num_trimesters + 1):
			period, created = LevelPeriod.objects.get_or_create(
				level=level,
				name=f'T{i}',
				defaults={'period_type': LevelPeriod.PeriodType.TRIMESTER, 'order': i},
			)
			if created:
				created_periods.append(LevelPeriodSerializer(period).data)

		return Response(
			{
				'level_id': level_id,
				'type': 'trimester',
				'created': len(created_periods),
				'periods': created_periods,
			},
			status=status.HTTP_201_CREATED,
		)


class UniversityDepartmentViewSet(SuperAdminOnlyWriteMixin, viewsets.ModelViewSet):
	serializer_class = UniversityDepartmentSerializer
	permission_classes = [IsAuthenticated]

	ALLOWED_ROLES = {
		User.Role.SUPERADMIN, User.Role.DIRECTOR,
		User.Role.SECRETARY, User.Role.TEACHER, User.Role.SUPERVISOR,
	}

	def get_queryset(self):
		user = self.request.user
		if user.role not in self.ALLOWED_ROLES:
			return UniversityDepartment.objects.none()
		qs = UniversityDepartment.objects.select_related('university').all().order_by('university_id', 'name')
		if user.role != User.Role.SUPERADMIN and user.school_id:
			qs = qs.filter(university_id=user.school_id)
		return qs

	@action(detail=True, methods=['get'], url_path='impact')
	def impact(self, request, pk=None):
		department = self.get_object()
		specialties_count = department.specialties.count()
		classes_count = SchoolClass.objects.filter(department=department).count()
		students_count = Student.objects.filter(current_class__department=department, is_active=True).count()
		subjects_count = StructuredSubject.objects.filter(department=department).count()
		return Response({
			'specialties': specialties_count,
			'classes': classes_count,
			'students': students_count,
			'structured_subjects': subjects_count,
		})

	def destroy(self, request, *args, **kwargs):
		department = self.get_object()
		force = request.query_params.get('force', '').lower() in {'true', '1'}
		specialties_count = department.specialties.count()
		classes_count = SchoolClass.objects.filter(department=department).count()
		students_count = Student.objects.filter(current_class__department=department, is_active=True).count()
		subjects_count = StructuredSubject.objects.filter(department=department).count()
		has_impact = any([specialties_count, classes_count, students_count, subjects_count])
		if has_impact and not force:
			return Response({
				'detail': 'Cet élément a des données liées. Utilisez ?force=true pour forcer la suppression.',
				'impact': {
					'specialties': specialties_count,
					'classes': classes_count,
					'students': students_count,
					'structured_subjects': subjects_count,
				},
			}, status=status.HTTP_409_CONFLICT)
		StructuredSubject.objects.filter(department=department).delete()
		SchoolClass.objects.filter(department=department).delete()
		department.delete()
		return Response(status=status.HTTP_204_NO_CONTENT)


class DepartmentSpecialtyViewSet(SuperAdminOnlyWriteMixin, viewsets.ModelViewSet):
	serializer_class = DepartmentSpecialtySerializer
	permission_classes = [IsAuthenticated]

	ALLOWED_ROLES = {
		User.Role.SUPERADMIN, User.Role.DIRECTOR,
		User.Role.SECRETARY, User.Role.TEACHER, User.Role.SUPERVISOR,
	}

	def get_queryset(self):
		user = self.request.user
		if user.role not in self.ALLOWED_ROLES:
			return DepartmentSpecialty.objects.none()
		qs = DepartmentSpecialty.objects.select_related('department', 'department__university').all().order_by('department_id', 'name')
		if user.role != User.Role.SUPERADMIN and user.school_id:
			qs = qs.filter(department__university_id=user.school_id)
		department_id = self.request.query_params.get('department_id')
		if department_id:
			qs = qs.filter(department_id=department_id)
		return qs

	@action(detail=True, methods=['get'], url_path='impact')
	def impact(self, request, pk=None):
		specialty = self.get_object()
		modules_count = specialty.modules.count()
		classes_count = SchoolClass.objects.filter(specialty=specialty).count()
		students_count = Student.objects.filter(specialty=specialty, is_active=True).count()
		subjects_count = StructuredSubject.objects.filter(specialty=specialty).count()
		return Response({
			'academic_modules': modules_count,
			'classes': classes_count,
			'students': students_count,
			'structured_subjects': subjects_count,
		})

	def destroy(self, request, *args, **kwargs):
		specialty = self.get_object()
		force = request.query_params.get('force', '').lower() in {'true', '1'}
		modules_count = specialty.modules.count()
		classes_count = SchoolClass.objects.filter(specialty=specialty).count()
		students_count = Student.objects.filter(specialty=specialty, is_active=True).count()
		subjects_count = StructuredSubject.objects.filter(specialty=specialty).count()
		has_impact = any([modules_count, classes_count, students_count, subjects_count])
		if has_impact and not force:
			return Response({
				'detail': 'Cet élément a des données liées. Utilisez ?force=true pour forcer la suppression.',
				'impact': {
					'academic_modules': modules_count,
					'classes': classes_count,
					'students': students_count,
					'structured_subjects': subjects_count,
				},
			}, status=status.HTTP_409_CONFLICT)
		StructuredSubject.objects.filter(specialty=specialty).delete()
		SchoolClass.objects.filter(specialty=specialty).delete()
		specialty.delete()
		return Response(status=status.HTTP_204_NO_CONTENT)


class AcademicModuleViewSet(SuperAdminOnlyWriteMixin, viewsets.ModelViewSet):
	serializer_class = AcademicModuleSerializer
	permission_classes = [IsAuthenticated, IsSuperAdmin]

	def get_queryset(self):
		return AcademicModule.objects.select_related('specialty', 'level', 'period').all().order_by('name')


class StructuredSubjectViewSet(SuperAdminOnlyWriteMixin, viewsets.ModelViewSet):
	serializer_class = StructuredSubjectSerializer
	permission_classes = [IsAuthenticated, IsSuperAdmin]

	def get_queryset(self):
		return StructuredSubject.objects.select_related(
			'cycle',
			'level',
			'period',
			'university',
			'department',
			'specialty',
			'module',
		).all().order_by('-created_at')


class AcademicStructureMetadataViewSet(viewsets.ViewSet):
	permission_classes = [IsAuthenticated, IsSuperAdmin]

	@action(detail=False, methods=['get'], url_path='form-options')
	def form_options(self, request):
		school_type = request.query_params.get('school_type')
		if school_type:
			school_type = str(school_type).strip().lower()
			allowed_school_types = {School.SchoolType.SCHOOL, School.SchoolType.UNIVERSITY}
			if school_type not in allowed_school_types:
				return Response(
					{
						'detail': 'school_type must be either school or university.'
					},
					status=status.HTTP_400_BAD_REQUEST,
				)
		cycle_id = request.query_params.get('cycle_id')
		level_id = request.query_params.get('level_id')
		university_id = request.query_params.get('university_id')
		department_id = request.query_params.get('department_id')
		specialty_id = request.query_params.get('specialty_id')

		cycles_qs = StudyCycle.objects.all().order_by('name')
		levels_qs = CycleLevel.objects.all().order_by('order', 'id')
		periods_qs = LevelPeriod.objects.all().order_by('order', 'id')
		departments_qs = UniversityDepartment.objects.all().order_by('name')
		specialties_qs = DepartmentSpecialty.objects.all().order_by('name')
		modules_qs = AcademicModule.objects.all().order_by('name')

		if cycle_id:
			levels_qs = levels_qs.filter(cycle_id=cycle_id)

		if level_id:
			periods_qs = periods_qs.filter(level_id=level_id)

		if university_id:
			departments_qs = departments_qs.filter(university_id=university_id)

		if department_id:
			specialties_qs = specialties_qs.filter(department_id=department_id)

		if specialty_id:
			modules_qs = modules_qs.filter(specialty_id=specialty_id)

		universities_qs = School.objects.filter(school_type=School.SchoolType.UNIVERSITY).order_by('name')

		if school_type and school_type != School.SchoolType.UNIVERSITY:
			return Response(
				{
					'mode': 'school',
					'cycles': StudyCycleSerializer(cycles_qs, many=True).data,
					'levels': CycleLevelSerializer(levels_qs, many=True).data,
				},
				status=status.HTTP_200_OK,
			)

		return Response(
			{
				'mode': 'university' if school_type == School.SchoolType.UNIVERSITY else 'mixed',
				'cycles': StudyCycleSerializer(cycles_qs, many=True).data,
				'levels': CycleLevelSerializer(levels_qs, many=True).data,
				'periods': LevelPeriodSerializer(periods_qs, many=True).data,
				'universities': [
					{'id': uni.id, 'name': uni.name, 'code': uni.code}
					for uni in universities_qs
				],
				'departments': UniversityDepartmentSerializer(departments_qs, many=True).data,
				'specialties': DepartmentSpecialtySerializer(specialties_qs, many=True).data,
				'modules': AcademicModuleSerializer(modules_qs, many=True).data,
			},
			status=status.HTTP_200_OK,
		)


class UniversityDirectorDashboardViewSet(viewsets.ViewSet):
	permission_classes = [IsAuthenticated]

	@action(detail=False, methods=['get'], url_path='cards')
	def cards(self, request):
		user = request.user
		if user.role != User.Role.DIRECTOR:
			return Response({'detail': 'Only director can access this endpoint.'}, status=status.HTTP_403_FORBIDDEN)

		if user.school_id is None:
			return Response({'detail': 'Director is not linked to an institution.'}, status=status.HTTP_400_BAD_REQUEST)

		try:
			school = School.objects.get(id=user.school_id)
		except School.DoesNotExist:
			return Response({'detail': 'Institution not found.'}, status=status.HTTP_404_NOT_FOUND)

		if school.school_type != School.SchoolType.UNIVERSITY:
			return Response({'detail': 'This dashboard is available only for university directors.'}, status=status.HTTP_400_BAD_REQUEST)

		departments = UniversityDepartment.objects.filter(university_id=school.id).annotate(
			specialties_count=Count('specialties', distinct=True),
			students_count=Count('specialties__students', filter=Q(specialties__students__is_active=True), distinct=True),
		).order_by('name')

		total_departments = departments.count()
		total_specialties = DepartmentSpecialty.objects.filter(department__university_id=school.id).count()

		department_rows = []
		for department in departments:
			specialties = DepartmentSpecialty.objects.filter(department=department).annotate(
				students_count=Count('students', filter=Q(students__is_active=True), distinct=True)
			).order_by('name')
			department_rows.append(
				{
					'department_id': department.id,
					'department_name': department.name,
					'specialties_count': department.specialties_count,
					'students_count': department.students_count,
					'specialties': [
						{
							'specialty_id': specialty.id,
							'specialty_name': specialty.name,
							'students_count': specialty.students_count,
						}
						for specialty in specialties
					],
				}
			)

		return Response(
			{
				'university_id': school.id,
				'university_name': school.name,
				'total_departments': total_departments,
				'total_specialties': total_specialties,
				'departments': department_rows,
			},
			status=status.HTTP_200_OK,
		)


class SecretaryDashboardViewSet(viewsets.ViewSet):
	permission_classes = [IsAuthenticated]

	@action(detail=False, methods=['get'], url_path='stats')
	def stats(self, request):
		user = request.user
		if not _is_in_roles(user, User.Role.SECRETARY, User.Role.DIRECTOR):
			return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

		if user.school_id is None:
			return Response({'detail': 'User is not linked to a school.'}, status=status.HTTP_400_BAD_REQUEST)

		try:
			school = School.objects.get(id=user.school_id)
		except School.DoesNotExist:
			return Response({'detail': 'School not found.'}, status=status.HTTP_404_NOT_FOUND)

		from accounts.models import SupervisorProfile, TeacherProfile, ParentProfile

		school_cycle = request.query_params.get('school_cycle')
		department_id = request.query_params.get('department_id')
		specialty_id = request.query_params.get('specialty_id')
		is_scoped = any([school_cycle, department_id, specialty_id])

		if is_scoped:
			students_qs = Student.objects.filter(school=school, is_active=True)
			classes_qs = SchoolClass.objects.filter(school=school, is_active=True)
			teachers_qs = TeacherProfile.objects.filter(school=school)

			if school_cycle:
				students_qs = students_qs.filter(current_class__level__school_cycle=school_cycle)
				classes_qs = classes_qs.filter(level__school_cycle=school_cycle)
				teachers_qs = teachers_qs.filter(
					teaching_assignments__school_class__level__school_cycle=school_cycle
				).distinct()
			elif department_id:
				students_qs = students_qs.filter(current_class__department_id=department_id)
				classes_qs = classes_qs.filter(department_id=department_id)
				teachers_qs = teachers_qs.filter(
					teaching_assignments__school_class__department_id=department_id
				).distinct()
			elif specialty_id:
				students_qs = students_qs.filter(specialty_id=specialty_id)
				classes_qs = classes_qs.filter(specialty_id=specialty_id)
				teachers_qs = teachers_qs.filter(
					teaching_assignments__school_class__specialty_id=specialty_id
				).distinct()

			return Response({
				'total_students': students_qs.count(),
				'total_classes': classes_qs.count(),
				'total_teachers': teachers_qs.count(),
			})

		total_students = Student.objects.filter(school=school, is_active=True).count()
		total_classes = SchoolClass.objects.filter(school=school, is_active=True).count()
		total_teachers = TeacherProfile.objects.filter(school=school).count()
		total_supervisors = SupervisorProfile.objects.filter(school=school).count()
		pending_class_changes = ClassChangeRequest.objects.filter(
			student__school=school,
			status=ClassChangeRequest.Status.PENDING,
		).count()

		if school.school_type == School.SchoolType.SCHOOL:
			total_parents = ParentProfile.objects.filter(school=school).count()
			return Response({
				'school_type': 'school',
				'total_students': total_students,
				'total_classes': total_classes,
				'total_teachers': total_teachers,
				'total_supervisors': total_supervisors,
				'total_parents': total_parents,
				'pending_class_changes': pending_class_changes,
			})

		total_departments = UniversityDepartment.objects.filter(university=school).count()
		total_specialties = DepartmentSpecialty.objects.filter(department__university=school).count()
		return Response({
			'school_type': 'university',
			'total_students': total_students,
			'total_classes': total_classes,
			'total_teachers': total_teachers,
			'total_supervisors': total_supervisors,
			'total_departments': total_departments,
			'total_specialties': total_specialties,
			'pending_class_changes': pending_class_changes,
		})


class SchoolDirectorDashboardViewSet(viewsets.ViewSet):
	permission_classes = [IsAuthenticated]

	@action(detail=False, methods=['get'], url_path='export-excel')
	def export_excel(self, request):
		user = request.user
		if user.role != User.Role.DIRECTOR:
			return Response({'detail': 'Only director can access this endpoint.'}, status=status.HTTP_403_FORBIDDEN)

		if user.school_id is None:
			return Response({'detail': 'Director is not linked to an institution.'}, status=status.HTTP_400_BAD_REQUEST)

		try:
			school = School.objects.get(id=user.school_id)
		except School.DoesNotExist:
			return Response({'detail': 'Institution not found.'}, status=status.HTTP_404_NOT_FOUND)

		if school.school_type != School.SchoolType.SCHOOL:
			return Response({'detail': 'This export is available only for school directors.'}, status=status.HTTP_400_BAD_REQUEST)

		workbook = Workbook()

		# Feuille 1 — Élèves
		students_sheet = workbook.active
		students_sheet.title = 'Élèves'
		students_sheet.append(['Nom complet', 'Genre', 'Date de naissance', 'Classe', 'N° appel', 'Statut'])
		students = Student.objects.filter(school=school, is_active=True).select_related('current_class')
		for s in students:
			students_sheet.append([
				s.full_name,
				s.gender,
				s.birth_date.strftime('%Y-%m-%d') if s.birth_date else '',
				s.current_class.name if s.current_class else '',
				s.call_number or '',
				s.status,
			])

		# Feuille 2 — Classes
		classes_sheet = workbook.create_sheet(title='Classes')
		classes_sheet.append(['Nom', 'Niveau', 'Capacité', 'Nb élèves'])
		classes = SchoolClass.objects.filter(school=school, is_active=True).select_related('level').annotate(
			student_count=Count('students', filter=Q(students__is_active=True))
		)
		for c in classes:
			classes_sheet.append([
				c.name,
				c.level.name if c.level else '',
				c.capacity or '',
				c.student_count,
			])

		# Feuille 3 — Professeurs
		teachers_sheet = workbook.create_sheet(title='Professeurs')
		teachers_sheet.append(['Nom complet', 'Téléphone'])
		for t in TeacherProfile.objects.filter(school=school).select_related('user'):
			teachers_sheet.append([t.user.full_name, t.user.phone])

		# Feuille 4 — Superviseurs
		supervisors_sheet = workbook.create_sheet(title='Superviseurs')
		supervisors_sheet.append(['Nom complet', 'Téléphone'])
		for sv in SupervisorProfile.objects.filter(school=school).select_related('user'):
			supervisors_sheet.append([sv.user.full_name, sv.user.phone])

		# Feuille 5 — Secrétaires
		secretaries_sheet = workbook.create_sheet(title='Secrétaires')
		secretaries_sheet.append(['Nom complet', 'Téléphone'])
		for sec in SecretaryProfile.objects.filter(school=school).select_related('user'):
			secretaries_sheet.append([sec.user.full_name, sec.user.phone])

		response = HttpResponse(
			content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
		)
		response['Content-Disposition'] = f'attachment; filename="{school.name}_export.xlsx"'
		workbook.save(response)
		return response


class StudentDocumentViewSet(ActivityLogMixin, viewsets.ModelViewSet):
	serializer_class = StudentDocumentSerializer
	permission_classes = [IsAuthenticated]
	log_target_type = 'student_document'
	log_target_name_field = 'label'

	def get_queryset(self):
		user = self.request.user
		qs = StudentDocument.objects.select_related('student')
		if user.role == User.Role.SUPERADMIN:
			student_id = self.request.query_params.get('student_id')
			if student_id:
				qs = qs.filter(student_id=student_id)
			return qs
		if user.school_id is None:
			return StudentDocument.objects.none()
		qs = qs.filter(student__school_id=user.school_id)
		student_id = self.request.query_params.get('student_id')
		if student_id:
			qs = qs.filter(student_id=student_id)
		return qs

	def perform_create(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can upload student documents.')
		student = serializer.validated_data['student']
		if self.request.user.role != User.Role.SUPERADMIN and student.school_id != self.request.user.school_id:
			raise PermissionDenied('Student does not belong to your school.')
		super().perform_create(serializer)

	def perform_update(self, serializer):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can update student documents.')
		super().perform_update(serializer)

	def perform_destroy(self, instance):
		if not _is_in_roles(self.request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can delete student documents.')
		instance.file.delete(save=False)
		super().perform_destroy(instance)

	@action(detail=False, methods=['post'], url_path='bulk-upload')
	def bulk_upload(self, request):
		if not _is_in_roles(request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Only superadmin/director/secretary can upload student documents.')

		student_id = request.data.get('student')
		if not student_id:
			return Response({'student': 'Ce champ est requis.'}, status=status.HTTP_400_BAD_REQUEST)

		try:
			student = Student.objects.get(pk=student_id)
		except Student.DoesNotExist:
			return Response({'student': 'Élève introuvable.'}, status=status.HTTP_404_NOT_FOUND)

		if request.user.role != User.Role.SUPERADMIN and student.school_id != request.user.school_id:
			raise PermissionDenied('Student does not belong to your school.')

		files = request.FILES.getlist('files')
		document_types = request.POST.getlist('document_types')
		labels = request.POST.getlist('labels')

		if not files:
			return Response({'files': 'Aucun fichier fourni.'}, status=status.HTTP_400_BAD_REQUEST)

		created = []
		for i, file in enumerate(files):
			doc_type = document_types[i] if i < len(document_types) else StudentDocument.DocumentType.OTHER
			label = labels[i] if i < len(labels) else ''
			doc = StudentDocument.objects.create(
				student=student,
				document_type=doc_type,
				label=label,
				file=file,
			)
			created.append(StudentDocumentSerializer(doc, context={'request': request}).data)

		return Response(created, status=status.HTTP_201_CREATED)
