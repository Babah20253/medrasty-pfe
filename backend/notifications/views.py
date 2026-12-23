from django.core.paginator import EmptyPage, Paginator
from django.db.models import Q
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from accounts.models import User
from academics.models import CycleLevel, DepartmentSpecialty, Level, SchoolClass, StudyCycle, UniversityDepartment
from schools.models import School
from notifications.models import Announcement, AnnouncementDelivery, EventNotification
from notifications.serializers import (
	AnnouncementCreateSerializer,
	AnnouncementDeliverySerializer,
	AnnouncementDetailSerializer,
	AnnouncementListSerializer,
	AnnouncementPreviewSerializer,
	AnnouncementRecipientSearchSerializer,
	EventNotificationSerializer,
	SendOTPSerializer,
	TeacherMessageCreateSerializer,
	VerifyOTPSerializer,
)
from notifications.services import search_target_students


class OTPViewSet(viewsets.ViewSet):
	permission_classes = [AllowAny]

	@action(detail=False, methods=['post'], url_path='send')
	def send_otp(self, request):
		serializer = SendOTPSerializer(data=request.data)
		serializer.is_valid(raise_exception=True)
		serializer.save()
		return Response({'detail': 'OTP sent.'}, status=status.HTTP_200_OK)

	@action(detail=False, methods=['post'], url_path='verify')
	def verify_otp(self, request):
		serializer = VerifyOTPSerializer(data=request.data)
		serializer.is_valid(raise_exception=True)
		return Response({'detail': 'OTP verified.'}, status=status.HTTP_200_OK)


def _paginate_queryset(queryset, page_number, page_size):
	paginator = Paginator(queryset, page_size)
	try:
		page = paginator.page(page_number)
	except EmptyPage:
		page = paginator.page(paginator.num_pages) if paginator.num_pages else []
	return page, paginator


class AnnouncementViewSet(viewsets.ModelViewSet):
	permission_classes = [IsAuthenticated]

	ALLOWED_ROLES = {'supervisor', 'secretary', 'director'}

	def _get_user_school(self):
		user = self.request.user
		if user.role not in self.ALLOWED_ROLES:
			raise PermissionDenied('Seul le surveillant, le secrétaire ou le directeur peut envoyer des messages.')
		if user.school_id is None:
			raise PermissionDenied('Aucun établissement associé à votre compte.')
		return School.objects.get(id=user.school_id)

	def get_queryset(self):
		school = self._get_user_school()
		return Announcement.objects.select_related(
			'school',
			'created_by',
			'level',
			'department',
			'specialty',
			'cycle',
			'cycle_level',
			'school_class',
			'student',
		).prefetch_related('attachments').filter(school=school).order_by('-created_at')

	def get_serializer_class(self):
		if self.action == 'create':
			return AnnouncementCreateSerializer
		if self.action == 'list':
			return AnnouncementListSerializer
		return AnnouncementDetailSerializer

	def get_serializer_context(self):
		context = super().get_serializer_context()
		if self.action in {'create', 'preview', 'search_students'}:
			context['school'] = self._get_user_school()
		return context

	def create(self, request, *args, **kwargs):
		serializer = self.get_serializer(data=request.data)
		serializer.is_valid(raise_exception=True)
		announcement = serializer.save()
		output = AnnouncementDetailSerializer(announcement, context={'request': request})
		return Response(output.data, status=status.HTTP_201_CREATED)

	def list(self, request, *args, **kwargs):
		queryset = self.get_queryset()
		params = request.query_params

		query = params.get('q', '').strip()
		if query:
			queryset = queryset.filter(Q(title__icontains=query) | Q(message__icontains=query))

		school_cycle = params.get('school_cycle')
		level_id = params.get('level_id')
		class_id = params.get('class_id')
		department_id = params.get('department_id')
		specialty_id = params.get('specialty_id')
		cycle_id = params.get('cycle_id')
		cycle_level_id = params.get('cycle_level_id')

		if school_cycle:
			queryset = queryset.filter(school_cycle=school_cycle)
		if level_id:
			queryset = queryset.filter(level_id=level_id)
		if class_id:
			queryset = queryset.filter(school_class_id=class_id)
		if department_id:
			queryset = queryset.filter(department_id=department_id)
		if specialty_id:
			queryset = queryset.filter(specialty_id=specialty_id)
		if cycle_id:
			queryset = queryset.filter(cycle_id=cycle_id)
		if cycle_level_id:
			queryset = queryset.filter(cycle_level_id=cycle_level_id)

		page_number = int(request.query_params.get('page', 1) or 1)
		page_size = int(request.query_params.get('page_size', 20) or 20)
		page_size = min(max(page_size, 1), 100)
		page, paginator = _paginate_queryset(queryset, page_number, page_size)

		serializer = self.get_serializer(page, many=True)
		return Response(
			{
				'count': paginator.count,
				'page': page.number if paginator.count else 1,
				'page_size': page_size,
				'num_pages': paginator.num_pages,
				'results': serializer.data,
			},
			status=status.HTTP_200_OK,
		)

	@action(detail=False, methods=['post'], url_path='preview')
	def preview(self, request):
		serializer = AnnouncementPreviewSerializer(data=request.data, context=self.get_serializer_context())
		serializer.is_valid(raise_exception=True)

		students = serializer.validated_data['preview_students']
		users = serializer.validated_data['preview_users']
		return Response(
			{
				'recipient_count': users.count(),
				'student_count': students.count(),
				'sample_recipients': [
					{
						'user_id': user.id,
						'full_name': user.full_name,
						'phone': user.phone,
					}
					for user in users[:20]
				],
			},
			status=status.HTTP_200_OK,
		)

	@action(detail=False, methods=['get'], url_path='form-options')
	def form_options(self, request):
		school = self._get_user_school()
		if school.school_type == School.SchoolType.SCHOOL:
			cycles = [
				{'value': Level.SchoolCycle.PRIMARY, 'label': 'Primary'},
				{'value': Level.SchoolCycle.COLLEGE, 'label': 'College'},
				{'value': Level.SchoolCycle.HIGH_SCHOOL, 'label': 'High School'},
			]
			levels = Level.objects.filter(
				school_cycle__in=[Level.SchoolCycle.PRIMARY, Level.SchoolCycle.COLLEGE, Level.SchoolCycle.HIGH_SCHOOL]
			).order_by('order')
			classes = SchoolClass.objects.filter(school=school).select_related('level').order_by('name')
			return Response(
				{
					'school_type': school.school_type,
					'target_audiences': [
						Announcement.TargetAudience.PARENTS,
						Announcement.TargetAudience.STUDENTS,
						Announcement.TargetAudience.BOTH,
					],
					'cycles': cycles,
					'levels': [{'id': level.id, 'name': level.name, 'school_cycle': level.school_cycle} for level in levels],
					'classes': [
						{
							'id': school_class.id,
							'name': school_class.name,
							'level_id': school_class.level_id,
							'school_cycle': school_class.level.school_cycle,
						}
						for school_class in classes
					],
				},
				status=status.HTTP_200_OK,
			)

		departments  = UniversityDepartment.objects.filter(university=school).order_by('name')
		specialties  = DepartmentSpecialty.objects.filter(department__university=school).order_by('name')
		cycles       = StudyCycle.objects.filter(institution_type='university').order_by('name')
		cycle_levels = CycleLevel.objects.filter(cycle__institution_type='university').order_by('order', 'id')
		classes = SchoolClass.objects.filter(school=school).select_related('department', 'specialty', 'cycle', 'cycle_level').order_by('name')
		return Response(
			{
				'school_type': school.school_type,
				'target_audiences': [
					Announcement.TargetAudience.STUDENTS,
					Announcement.TargetAudience.BOTH,
				],
				'departments': [{'id': item.id, 'name': item.name} for item in departments],
				'specialties': [{'id': item.id, 'name': item.name, 'department_id': item.department_id} for item in specialties],
				'cycles': [{'id': item.id, 'name': item.name} for item in cycles],
				'cycle_levels': [{'id': item.id, 'name': item.name, 'cycle_id': item.cycle_id} for item in cycle_levels],
				'classes': [
					{
						'id': school_class.id,
						'name': school_class.name,
						'department_id': school_class.department_id,
						'specialty_id': school_class.specialty_id,
						'cycle_id': school_class.cycle_id,
						'cycle_level_id': school_class.cycle_level_id,
					}
					for school_class in classes
				],
			},
			status=status.HTTP_200_OK,
		)

	@action(detail=False, methods=['get'], url_path='search-students')
	def search_students(self, request):
		school = self._get_user_school()
		payload = {'q': request.query_params.get('q', '')}
		for key in ['school_cycle', 'level', 'department', 'specialty', 'cycle', 'cycle_level', 'school_class', 'student']:
			value = request.query_params.get(key)
			if value not in [None, '']:
				payload[key] = value
		serializer = AnnouncementRecipientSearchSerializer(data=payload, context={'school': school})
		serializer.is_valid(raise_exception=True)

		filters = serializer.build_filters(serializer.validated_data)
		query = serializer.validated_data.get('q', '')
		students = search_target_students(school=school, filters=filters, query=query)

		return Response(
			[
				{
					'id': student.id,
					'full_name': student.full_name,
					'call_number': student.call_number,
					'registration_number': student.registration_number,
					'class_id': student.current_class_id,
					'class_name': student.current_class.name,
				}
				for student in students[:30]
			],
			status=status.HTTP_200_OK,
		)


class TeacherMessageViewSet(viewsets.ViewSet):
	permission_classes = [IsAuthenticated]

	def _require_teacher(self, user):
		if user.role != 'teacher':
			raise PermissionDenied('Only teachers can access this endpoint.')

	@action(detail=False, methods=['get'], url_path='my-classes')
	def my_classes(self, request):
		self._require_teacher(request.user)
		from academics.models import TeachingAssignment

		assignments = TeachingAssignment.objects.select_related(
			'school_class', 'school_class__school',
			'school_class__cycle_level', 'school_class__specialty',
			'structured_subject',
		).filter(teacher__user=request.user).order_by('school_class__name')

		results = []
		seen_classes = {}
		for a in assignments:
			cid = a.school_class_id
			if cid not in seen_classes:
				seen_classes[cid] = {
					'class_id': cid,
					'class_name': a.school_class.name,
					'school_type': a.school_class.school.school_type,
					'subjects': [],
				}
			if a.structured_subject:
				seen_classes[cid]['subjects'].append({
					'id': a.structured_subject_id,
					'name': a.structured_subject.name,
				})

		return Response(list(seen_classes.values()), status=status.HTTP_200_OK)

	def create(self, request):
		self._require_teacher(request.user)
		serializer = TeacherMessageCreateSerializer(
			data=request.data, context={'request': request}
		)
		serializer.is_valid(raise_exception=True)
		announcement = serializer.save()
		return Response({
			'id': announcement.id,
			'title': announcement.title,
			'message': announcement.message,
			'recipient_count': announcement.recipient_count,
			'created_at': announcement.created_at,
		}, status=status.HTTP_201_CREATED)

	def destroy(self, request, pk=None):
		self._require_teacher(request.user)
		from notifications.models import Announcement
		try:
			announcement = Announcement.objects.get(pk=pk, created_by=request.user)
		except Announcement.DoesNotExist:
			return Response({'detail': 'Message introuvable.'}, status=status.HTTP_404_NOT_FOUND)
		announcement.delete()
		return Response(status=status.HTTP_204_NO_CONTENT)

	def list(self, request):
		self._require_teacher(request.user)
		from django.db.models import Count, Q
		from notifications.models import Announcement
		qs = Announcement.objects.prefetch_related('attachments').filter(
			created_by=request.user
		).annotate(
			read_count=Count('deliveries', filter=Q(deliveries__is_read=True))
		).order_by('-created_at')
		results = []
		for a in qs:
			results.append({
				'id': a.id,
				'title': a.title,
				'message': a.message,
				'subject_name': a.structured_subject.name if a.structured_subject else None,
				'recipient_count': a.recipient_count,
				'read_count': a.read_count,
				'attachments': [
					{
						'id': att.id,
						'type': att.attachment_type,
						'name': att.original_name,
						'url': request.build_absolute_uri(att.file.url),
					}
					for att in a.attachments.all()
				],
				'created_at': a.created_at,
			})
		return Response(results, status=status.HTTP_200_OK)


class AnnouncementInboxViewSet(viewsets.ReadOnlyModelViewSet):
	permission_classes = [IsAuthenticated]
	serializer_class = AnnouncementDeliverySerializer

	def get_queryset(self):
		return AnnouncementDelivery.objects.select_related(
			'announcement', 'announcement__created_by'
		).prefetch_related('announcement__attachments').filter(
			recipient=self.request.user
		).order_by('-created_at')

	def list(self, request, *args, **kwargs):
		queryset = self.get_queryset()
		query = request.query_params.get('q', '').strip()
		if query:
			queryset = queryset.filter(
				Q(announcement__title__icontains=query)
				| Q(announcement__message__icontains=query)
			)

		page_number = int(request.query_params.get('page', 1) or 1)
		page_size = int(request.query_params.get('page_size', 20) or 20)
		page_size = min(max(page_size, 1), 100)
		page, paginator = _paginate_queryset(queryset, page_number, page_size)

		serializer = self.get_serializer(page, many=True)
		return Response(
			{
				'count': paginator.count,
				'page': page.number if paginator.count else 1,
				'page_size': page_size,
				'num_pages': paginator.num_pages,
				'unread_count': queryset.filter(is_read=False).count(),
				'results': serializer.data,
			},
			status=status.HTTP_200_OK,
		)

	@action(detail=True, methods=['post'], url_path='mark-read')
	def mark_read(self, request, pk=None):
		delivery = self.get_object()
		if not delivery.is_read:
			delivery.is_read = True
			delivery.read_at = timezone.now()
			delivery.save(update_fields=['is_read', 'read_at'])
		return Response({'detail': 'Notification marked as read.'}, status=status.HTTP_200_OK)

	@action(detail=False, methods=['post'], url_path='mark-all-read')
	def mark_all_read(self, request):
		updated = self.get_queryset().filter(is_read=False).update(is_read=True, read_at=timezone.now())
		return Response({'detail': 'All notifications marked as read.', 'updated': updated}, status=status.HTTP_200_OK)


class EventNotificationViewSet(viewsets.ReadOnlyModelViewSet):
	permission_classes = [IsAuthenticated]
	serializer_class = EventNotificationSerializer

	def get_queryset(self):
		queryset = EventNotification.objects.select_related('student').filter(recipient=self.request.user).order_by('-created_at')
		category = self.request.query_params.get('category')
		if category:
			queryset = queryset.filter(category=category)
		return queryset

	def list(self, request, *args, **kwargs):
		queryset = self.get_queryset()
		page_number = int(request.query_params.get('page', 1) or 1)
		page_size = int(request.query_params.get('page_size', 20) or 20)
		page_size = min(max(page_size, 1), 100)
		page, paginator = _paginate_queryset(queryset, page_number, page_size)

		serializer = self.get_serializer(page, many=True)
		return Response(
			{
				'count': paginator.count,
				'page': page.number if paginator.count else 1,
				'page_size': page_size,
				'num_pages': paginator.num_pages,
				'unread_count': queryset.filter(is_read=False).count(),
				'results': serializer.data,
			},
			status=status.HTTP_200_OK,
		)

	@action(detail=True, methods=['post'], url_path='mark-read')
	def mark_read(self, request, pk=None):
		notification = self.get_object()
		if not notification.is_read:
			notification.is_read = True
			notification.read_at = timezone.now()
			notification.save(update_fields=['is_read', 'read_at'])
		return Response({'detail': 'Event notification marked as read.'}, status=status.HTTP_200_OK)

	@action(detail=False, methods=['post'], url_path='mark-all-read')
	def mark_all_read(self, request):
		updated = self.get_queryset().filter(is_read=False).update(is_read=True, read_at=timezone.now())
		return Response({'detail': 'All event notifications marked as read.', 'updated': updated}, status=status.HTTP_200_OK)
