from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from accounts.models import User
from academics.models import AcademicYear, SchoolClass, Student
from accounts.models import ParentProfile
from enrollment.models import (
	EnrollmentForm,
	EnrollmentFormField,
	EnrollmentLink,
	EnrollmentRequest,
	EnrollmentRequestDocument,
)
from enrollment.serializers import (
	EnrollmentFormFieldSerializer,
	EnrollmentFormSerializer,
	EnrollmentLinkSerializer,
	EnrollmentRequestSerializer,
	PublicEnrollmentSubmitSerializer,
)
from schools.models import School


def _is_in_roles(user, *roles):
	return user.role in set(roles)


# ─── Secretary / Director — Manage enrollment form ───────────────────────────

class EnrollmentFormViewSet(viewsets.ViewSet):
	permission_classes = [IsAuthenticated]

	DEFAULT_FIELDS = [
		{'field_key': EnrollmentFormField.FieldKey.FULL_NAME,    'label': 'Nom et prénom de l\'élève',       'is_required': True,  'order': 0},
		{'field_key': EnrollmentFormField.FieldKey.GENDER,       'label': 'Genre',                           'is_required': True,  'order': 1},
		{'field_key': EnrollmentFormField.FieldKey.BIRTH_DATE,   'label': 'Date de naissance',               'is_required': True,  'order': 2},
		{'field_key': EnrollmentFormField.FieldKey.PHOTO,        'label': 'Photo de l\'élève',               'is_required': False, 'order': 3},
		{'field_key': EnrollmentFormField.FieldKey.NNI,          'label': 'Numéro National d\'Identité',     'is_required': False, 'order': 4},
		{'field_key': EnrollmentFormField.FieldKey.PARENT_NAME,  'label': 'Nom du parent / tuteur',          'is_required': True,  'order': 5},
		{'field_key': EnrollmentFormField.FieldKey.PARENT_PHONE, 'label': 'Téléphone du parent / tuteur',   'is_required': True,  'order': 6},
		{'field_key': EnrollmentFormField.FieldKey.DOCUMENT,     'label': 'Pièces jointes (acte de naissance, etc.)', 'is_required': False, 'order': 7},
	]

	def _get_form(self, user):
		school_id = user.school_id
		if not school_id:
			return None
		form, created = EnrollmentForm.objects.get_or_create(school_id=school_id)
		if created:
			EnrollmentFormField.objects.bulk_create([
				EnrollmentFormField(form=form, **field)
				for field in self.DEFAULT_FIELDS
			])
		return form

	@action(detail=False, methods=['get'], url_path='my-form')
	def my_form(self, request):
		if not _is_in_roles(request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Permission insuffisante.')
		form = self._get_form(request.user)
		if not form:
			return Response({'detail': 'Utilisateur non lié à une école.'}, status=status.HTTP_400_BAD_REQUEST)
		return Response(EnrollmentFormSerializer(form, context={'request': request}).data)

	@action(detail=False, methods=['post'], url_path='activate')
	def activate(self, request):
		if not _is_in_roles(request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Permission insuffisante.')
		form = self._get_form(request.user)
		form.is_active = True
		form.save(update_fields=['is_active'])
		return Response({'detail': 'Lien d\'inscription activé.', 'enrollment_link': f"/enroll/{form.school.code}"})

	@action(detail=False, methods=['post'], url_path='deactivate')
	def deactivate(self, request):
		if not _is_in_roles(request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Permission insuffisante.')
		form = self._get_form(request.user)
		form.is_active = False
		form.save(update_fields=['is_active'])
		return Response({'detail': 'Lien d\'inscription désactivé.'})

	@action(detail=False, methods=['post'], url_path='fields')
	def add_field(self, request):
		if not _is_in_roles(request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Permission insuffisante.')
		form = self._get_form(request.user)
		serializer = EnrollmentFormFieldSerializer(data=request.data)
		serializer.is_valid(raise_exception=True)
		field = serializer.save(form=form)
		return Response(EnrollmentFormFieldSerializer(field).data, status=status.HTTP_201_CREATED)

	@action(detail=True, methods=['patch'], url_path='fields/(?P<field_id>[^/.]+)/edit')
	def edit_field(self, request, pk=None, field_id=None):
		if not _is_in_roles(request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Permission insuffisante.')
		form = self._get_form(request.user)
		try:
			field = form.fields.get(pk=field_id)
		except EnrollmentFormField.DoesNotExist:
			return Response({'detail': 'Champ introuvable.'}, status=status.HTTP_404_NOT_FOUND)
		serializer = EnrollmentFormFieldSerializer(field, data=request.data, partial=True)
		serializer.is_valid(raise_exception=True)
		serializer.save()
		return Response(serializer.data)

	@action(detail=True, methods=['delete'], url_path='fields/(?P<field_id>[^/.]+)/remove')
	def remove_field(self, request, pk=None, field_id=None):
		if not _is_in_roles(request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Permission insuffisante.')
		form = self._get_form(request.user)
		try:
			field = form.fields.get(pk=field_id)
		except EnrollmentFormField.DoesNotExist:
			return Response({'detail': 'Champ introuvable.'}, status=status.HTTP_404_NOT_FOUND)
		field.delete()
		return Response(status=status.HTTP_204_NO_CONTENT)


# ─── Secretary — Manage enrollment requests ───────────────────────────────────

class EnrollmentRequestViewSet(viewsets.ReadOnlyModelViewSet):
	serializer_class = EnrollmentRequestSerializer
	permission_classes = [IsAuthenticated]

	def get_queryset(self):
		user = self.request.user
		if not _is_in_roles(user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			return EnrollmentRequest.objects.none()
		qs = EnrollmentRequest.objects.select_related('approved_by', 'student').prefetch_related('documents')
		if user.role != User.Role.SUPERADMIN:
			qs = qs.filter(school_id=user.school_id)
		status_filter = self.request.query_params.get('status')
		if status_filter:
			qs = qs.filter(status=status_filter)
		return qs

	@action(detail=True, methods=['post'], url_path='approve')
	def approve(self, request, pk=None):
		if not _is_in_roles(request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Permission insuffisante.')

		enrollment = self.get_object()
		if enrollment.status != EnrollmentRequest.Status.PENDING:
			return Response({'detail': 'Cette demande a déjà été traitée.'}, status=status.HTTP_400_BAD_REQUEST)

		class_id = request.data.get('class_id')
		academic_year_id = request.data.get('academic_year_id')
		parent_password = request.data.get('parent_password')

		if not class_id or not academic_year_id:
			return Response(
				{'detail': 'class_id et academic_year_id sont requis pour approuver.'},
				status=status.HTTP_400_BAD_REQUEST,
			)

		try:
			school_class = SchoolClass.objects.get(pk=class_id, school_id=enrollment.school_id)
			academic_year = AcademicYear.objects.get(pk=academic_year_id, school_id=enrollment.school_id)
		except (SchoolClass.DoesNotExist, AcademicYear.DoesNotExist):
			return Response({'detail': 'Classe ou année scolaire introuvable.'}, status=status.HTTP_404_NOT_FOUND)

		from django.db import transaction
		from django.db.models import Max

		with transaction.atomic():
			# Create or find parent account
			parent = None
			if enrollment.parent_phone:
				existing_user = User.objects.filter(phone=enrollment.parent_phone).first()
				if existing_user and hasattr(existing_user, 'parent_profile'):
					parent = existing_user.parent_profile
				elif not existing_user:
					pwd = parent_password or User.objects.make_random_password()
					parent_user = User.objects.create_user(
						phone=enrollment.parent_phone,
						password=pwd,
						role=User.Role.PARENT,
						full_name=enrollment.parent_name or enrollment.full_name,
					)
					parent = ParentProfile.objects.create(user=parent_user, school=enrollment.school)

			if not parent:
				return Response(
					{'detail': 'Numéro de téléphone du parent requis pour créer le compte.'},
					status=status.HTTP_400_BAD_REQUEST,
				)

			# Assign call number
			last_call = (
				Student.objects.filter(
					current_class=school_class,
					academic_year=academic_year,
					call_number__isnull=False,
				).aggregate(last=Max('call_number'))['last'] or 0
			)

			birth_date = enrollment.birth_date or request.data.get('birth_date')
			if not birth_date:
				return Response(
					{'detail': 'La date de naissance est requise. Le parent ne l\'a pas renseignée, veuillez la fournir dans birth_date.'},
					status=status.HTTP_400_BAD_REQUEST,
				)

			student = Student.objects.create(
				school=enrollment.school,
				parent=parent,
				current_class=school_class,
				academic_year=academic_year,
				full_name=enrollment.full_name,
				gender=enrollment.gender or 'male',
				birth_date=birth_date,
				nni=enrollment.nni or '',
				profile_photo=enrollment.photo,
				student_type=Student.StudentType.SCHOOL_STUDENT,
				call_number=last_call + 1,
			)

			# Transfer documents
			from academics.models import StudentDocument
			for doc in enrollment.documents.all():
				StudentDocument.objects.create(
					student=student,
					document_type=StudentDocument.DocumentType.OTHER,
					label=doc.label,
					file=doc.file,
				)

			enrollment.status = EnrollmentRequest.Status.APPROVED
			enrollment.approved_by = request.user
			enrollment.approved_at = timezone.now()
			enrollment.student = student
			enrollment.save(update_fields=['status', 'approved_by', 'approved_at', 'student'])

		return Response({
			'detail': 'Demande approuvée. Élève créé avec succès.',
			'student_id': student.id,
			'student_name': student.full_name,
		}, status=status.HTTP_200_OK)

	@action(detail=True, methods=['post'], url_path='reject')
	def reject(self, request, pk=None):
		if not _is_in_roles(request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			raise PermissionDenied('Permission insuffisante.')
		enrollment = self.get_object()
		if enrollment.status != EnrollmentRequest.Status.PENDING:
			return Response({'detail': 'Cette demande a déjà été traitée.'}, status=status.HTTP_400_BAD_REQUEST)
		enrollment.status = EnrollmentRequest.Status.REJECTED
		enrollment.approved_by = request.user
		enrollment.approved_at = timezone.now()
		enrollment.save(update_fields=['status', 'approved_by', 'approved_at'])
		return Response({'detail': 'Demande rejetée.'})


# ─── Secretary / Director — Enrollment links ─────────────────────────────────

class EnrollmentLinkViewSet(viewsets.ViewSet):
	permission_classes = [IsAuthenticated]

	def list(self, request):
		if not _is_in_roles(request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			return Response({'detail': 'Permission insuffisante.'}, status=status.HTTP_403_FORBIDDEN)
		qs = EnrollmentLink.objects.select_related('department', 'specialty', 'level', 'school_class')
		if request.user.role != User.Role.SUPERADMIN:
			qs = qs.filter(school_id=request.user.school_id)
		return Response(EnrollmentLinkSerializer(qs.order_by('-created_at'), many=True).data)

	def create(self, request):
		if not _is_in_roles(request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			return Response({'detail': 'Permission insuffisante.'}, status=status.HTTP_403_FORBIDDEN)
		school_id = request.user.school_id
		if not school_id:
			return Response({'detail': 'Utilisateur non lié à une école.'}, status=status.HTTP_400_BAD_REQUEST)
		data = request.data
		link = EnrollmentLink.objects.create(
			school_id=school_id,
			created_by=request.user,
			school_cycle=data.get('school_cycle') or None,
			level_id=data.get('level_id') or None,
			department_id=data.get('department_id') or None,
			specialty_id=data.get('specialty_id') or None,
			cycle_level_id=data.get('cycle_level_id') or None,
			school_class_id=data.get('school_class_id') or None,
		)
		return Response(EnrollmentLinkSerializer(link).data, status=status.HTTP_201_CREATED)

	def destroy(self, request, pk=None):
		if not _is_in_roles(request.user, User.Role.SUPERADMIN, User.Role.DIRECTOR, User.Role.SECRETARY):
			return Response({'detail': 'Permission insuffisante.'}, status=status.HTTP_403_FORBIDDEN)
		try:
			link = EnrollmentLink.objects.get(pk=pk)
		except EnrollmentLink.DoesNotExist:
			return Response({'detail': 'Lien introuvable.'}, status=status.HTTP_404_NOT_FOUND)
		if request.user.role != User.Role.SUPERADMIN and link.school_id != request.user.school_id:
			return Response({'detail': 'Permission insuffisante.'}, status=status.HTTP_403_FORBIDDEN)
		link.delete()
		return Response(status=status.HTTP_204_NO_CONTENT)


# ─── Public — Submit enrollment request (no auth) ────────────────────────────

class PublicEnrollmentViewSet(viewsets.ViewSet):
	permission_classes = [AllowAny]

	@action(detail=False, methods=['get'], url_path='(?P<school_code>[^/.]+)/form')
	def get_form(self, request, school_code=None):
		try:
			school = School.objects.get(code=school_code)
		except School.DoesNotExist:
			return Response({'detail': 'Établissement introuvable.'}, status=status.HTTP_404_NOT_FOUND)
		try:
			form = school.enrollment_form
		except EnrollmentForm.DoesNotExist:
			return Response({'detail': 'Aucun formulaire d\'inscription configuré.'}, status=status.HTTP_404_NOT_FOUND)
		if not form.is_active:
			return Response({'detail': 'Les inscriptions sont actuellement fermées.'}, status=status.HTTP_403_FORBIDDEN)
		return Response(EnrollmentFormSerializer(form, context={'request': request}).data)

	@action(detail=False, methods=['post'], url_path='(?P<school_code>[^/.]+)/submit')
	def submit(self, request, school_code=None):
		try:
			school = School.objects.get(code=school_code)
		except School.DoesNotExist:
			return Response({'detail': 'Établissement introuvable.'}, status=status.HTTP_404_NOT_FOUND)
		try:
			form = school.enrollment_form
		except EnrollmentForm.DoesNotExist:
			return Response({'detail': 'Aucun formulaire configuré.'}, status=status.HTTP_404_NOT_FOUND)
		if not form.is_active:
			return Response({'detail': 'Les inscriptions sont actuellement fermées.'}, status=status.HTTP_403_FORBIDDEN)

		serializer = PublicEnrollmentSubmitSerializer(data=request.data)
		serializer.is_valid(raise_exception=True)
		data = serializer.validated_data

		documents = data.pop('documents', [])
		document_labels = data.pop('document_labels', [])

		enrollment = EnrollmentRequest.objects.create(school=school, **data)

		for i, file in enumerate(documents):
			label = document_labels[i] if i < len(document_labels) else 'Document'
			EnrollmentRequestDocument.objects.create(request=enrollment, label=label, file=file)

		return Response({
			'detail': 'Demande d\'inscription envoyée avec succès. L\'établissement vous contactera.',
			'request_id': enrollment.id,
		}, status=status.HTTP_201_CREATED)
