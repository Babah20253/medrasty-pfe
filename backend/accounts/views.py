from django.db.models import Q
from rest_framework import mixins, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView

from accounts.models import User, DirectorProfile
from accounts.permissions import IsSuperAdmin
from accounts.serializers import (
	LoginSerializer,
	PasswordResetConfirmSerializer,
	PasswordResetRequestSerializer,
	UserCreateSerializer,
	UserSerializer,
)
from activity_logs.models import ActivityLog
from activity_logs.mixins import _get_client_ip
from notifications.services import send_password_reset_otp, verify_password_reset_otp, check_password_reset_otp, send_phone_change_otp, verify_phone_change_otp


class LoginView(TokenObtainPairView):
	serializer_class = LoginSerializer
	permission_classes = [AllowAny]


def _filter_users_by_school(queryset, school_id):
	return queryset.filter(
		Q(director_profile__school_id=school_id)
		| Q(secretary_profile__school_id=school_id)
		| Q(teacher_profile__school_id=school_id)
		| Q(supervisor_profile__school_id=school_id)
		| Q(parent_profile__school_id=school_id)
	).distinct()


class UserViewSet(mixins.CreateModelMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
	permission_classes = [IsAuthenticated]

	def get_queryset(self):
		qs = User.objects.all().order_by('-created_at')
		user = self.request.user
		if user.role == User.Role.SUPERADMIN:
			return qs
		if user.school_id is None:
			return User.objects.none()
		qs = _filter_users_by_school(qs, user.school_id)

		params = self.request.query_params
		school_cycle = params.get('school_cycle')
		department_id = params.get('department_id')
		specialty_id = params.get('specialty_id')

		if school_cycle:
			qs = qs.filter(
				Q(teacher_profile__teaching_assignments__school_class__level__school_cycle=school_cycle) |
				Q(supervisor_profile__school_id=user.school_id)
			).distinct()
		elif department_id:
			qs = qs.filter(
				Q(teacher_profile__teaching_assignments__school_class__department_id=department_id) |
				Q(supervisor_profile__school_id=user.school_id)
			).distinct()
		elif specialty_id:
			qs = qs.filter(
				Q(teacher_profile__teaching_assignments__school_class__specialty_id=specialty_id) |
				Q(supervisor_profile__school_id=user.school_id)
			).distinct()

		return qs

	def get_serializer_class(self):
		if self.action == 'create':
			return UserCreateSerializer
		return UserSerializer

	def create(self, request, *args, **kwargs):
		serializer = self.get_serializer(data=request.data)
		serializer.is_valid(raise_exception=True)
		user = serializer.save()
		ActivityLog.objects.create(
			user=request.user,
			school_id=getattr(request.user, 'school_id', None),
			action=ActivityLog.Action.CREATE,
			target_type='user',
			target_id=user.id,
			target_name=user.full_name,
			detail=f'a créé le compte {user.role} "{user.full_name}"',
			ip_address=_get_client_ip(request),
		)
		return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)

	@action(detail=True, methods=['patch'], url_path='profile')
	def update_profile(self, request, pk=None):
		target = self.get_object()
		current_user = request.user

		if current_user.role != User.Role.SUPERADMIN and current_user.id != target.id:
			return Response({'detail': 'Permission insuffisante.'}, status=status.HTTP_403_FORBIDDEN)

		allowed_fields = {'full_name'}
		data = {k: v for k, v in request.data.items() if k in allowed_fields}

		for field, value in data.items():
			setattr(target, field, value)
		target.save(update_fields=list(data.keys()))
		return Response(UserSerializer(target, context={'request': request}).data)

	@action(detail=False, methods=['post'], url_path='request-phone-change')
	def request_phone_change(self, request):
		from accounts.phone_validators import validate_mauritanian_phone

		new_phone = request.data.get('new_phone', '').strip()
		if not new_phone:
			return Response({'new_phone': 'Ce champ est requis.'}, status=status.HTTP_400_BAD_REQUEST)

		try:
			new_phone = validate_mauritanian_phone(new_phone)
		except serializers.ValidationError as e:
			return Response({'new_phone': e.detail}, status=status.HTTP_400_BAD_REQUEST)

		if User.objects.filter(phone=new_phone).exclude(pk=request.user.pk).exists():
			return Response({'new_phone': 'Ce numéro est déjà utilisé.'}, status=status.HTTP_400_BAD_REQUEST)

		send_phone_change_otp(new_phone)
		return Response({'detail': 'OTP envoyé sur le nouveau numéro.'}, status=status.HTTP_200_OK)

	@action(detail=False, methods=['post'], url_path='confirm-phone-change')
	def confirm_phone_change(self, request):
		from accounts.phone_validators import validate_mauritanian_phone

		new_phone = request.data.get('new_phone', '').strip()
		code = request.data.get('code', '').strip()

		if not new_phone or not code:
			return Response({'detail': 'new_phone et code sont requis.'}, status=status.HTTP_400_BAD_REQUEST)

		try:
			new_phone = validate_mauritanian_phone(new_phone)
		except serializers.ValidationError as e:
			return Response({'new_phone': e.detail}, status=status.HTTP_400_BAD_REQUEST)

		if not verify_phone_change_otp(new_phone=new_phone, code=code):
			return Response({'detail': 'Code invalide ou expiré.'}, status=status.HTTP_400_BAD_REQUEST)

		if User.objects.filter(phone=new_phone).exclude(pk=request.user.pk).exists():
			return Response({'new_phone': 'Ce numéro est déjà utilisé.'}, status=status.HTTP_400_BAD_REQUEST)

		request.user.phone = new_phone
		request.user.save(update_fields=['phone'])
		return Response({'detail': 'Numéro de téléphone mis à jour avec succès.', 'phone': new_phone})

	@action(detail=False, methods=['get'], url_path='me')
	def me(self, request):
		user = request.user
		school_id = user.school_id
		school_name = None
		school_logo = None
		school_type = None
		if school_id:
			from schools.models import School
			try:
				school = School.objects.get(id=school_id)
				school_name = school.name
				school_type = school.school_type
				school_logo = request.build_absolute_uri(school.logo.url) if school.logo else None
			except School.DoesNotExist:
				pass
		return Response({
			'id': user.id,
			'full_name': user.full_name,
			'phone': user.phone,
			'role': user.role,
			'profile_photo': request.build_absolute_uri(user.profile_photo.url) if user.profile_photo else None,
			'school_id': school_id,
			'school_name': school_name,
			'school_type': school_type,
			'school_logo': school_logo,
		})

	@action(detail=False, methods=['patch', 'delete'], url_path='photo')
	def photo(self, request):
		"""Modifier ou supprimer la photo de profil du compte courant."""
		user = request.user

		if request.method == 'DELETE':
			if not user.profile_photo:
				return Response({'detail': 'Aucune photo de profil à supprimer.'}, status=status.HTTP_400_BAD_REQUEST)
			user.profile_photo.delete(save=False)
			user.profile_photo = None
			user.save(update_fields=['profile_photo'])
			return Response(UserSerializer(user, context={'request': request}).data, status=status.HTTP_200_OK)

		profile_photo = request.FILES.get('profile_photo')
		if not profile_photo:
			return Response({'profile_photo': 'Une image est requise.'}, status=status.HTTP_400_BAD_REQUEST)

		if user.profile_photo:
			user.profile_photo.delete(save=False)

		user.profile_photo = profile_photo
		user.save(update_fields=['profile_photo'])
		return Response(UserSerializer(user, context={'request': request}).data, status=status.HTTP_200_OK)

	@action(detail=True, methods=['post'], url_path='activate', permission_classes=[IsAuthenticated])
	def activate(self, request, pk=None):
		target = self.get_object()
		current_user = request.user

		if current_user.role == User.Role.SUPERADMIN:
			pass
		elif current_user.role == User.Role.DIRECTOR:
			if target.school_id != current_user.school_id:
				return Response({'detail': 'Permission insuffisante.'}, status=status.HTTP_403_FORBIDDEN)
		else:
			return Response({'detail': 'Permission insuffisante.'}, status=status.HTTP_403_FORBIDDEN)

		if target.is_active:
			return Response({'detail': 'Cet utilisateur est déjà actif.'}, status=status.HTTP_400_BAD_REQUEST)

		target.is_active = True
		target.save(update_fields=['is_active'])
		return Response({'detail': f'Utilisateur {target.phone} activé avec succès.'}, status=status.HTTP_200_OK)

	@action(detail=True, methods=['post'], url_path='deactivate', permission_classes=[IsAuthenticated])
	def deactivate(self, request, pk=None):
		"""Désactiver un utilisateur (superadmin, director de l'école, ou la personne elle-même)."""
		target = self.get_object()
		current_user = request.user

		# Seul le super-admin peut désactiver n'importe quel utilisateur
		if current_user.role == User.Role.SUPERADMIN:
			pass  # autorisé
		# Un directeur peut désactiver les utilisateurs de sa propre école
		elif current_user.role == User.Role.DIRECTOR:
			if target.school_id != current_user.school_id:
				return Response(
					{'detail': 'Vous ne pouvez pas désactiver un utilisateur d\'une autre école.'},
					status=status.HTTP_403_FORBIDDEN
				)
		else:
			return Response({'detail': 'Permission insuffisante.'}, status=status.HTTP_403_FORBIDDEN)

		if not target.is_active:
			return Response({'detail': 'Cet utilisateur est déjà inactif.'}, status=status.HTTP_400_BAD_REQUEST)

		target.is_active = False
		target.save(update_fields=['is_active'])
		
		# Si c'est un directeur qui est désactivé, on ne désactive pas l'école
		# (car elle peut avoir d'autres utilisateurs)
		return Response(
			{'detail': f'Utilisateur {target.phone} désactivé avec succès.'},
			status=status.HTTP_200_OK
		)

	@action(detail=True, methods=['post'], url_path='delete', permission_classes=[IsAuthenticated])
	def delete_user(self, request, pk=None):
		"""Supprimer un utilisateur (seulement super-admin pour directeur, directeur pour autres)."""
		target = self.get_object()
		current_user = request.user

		# Seul le super-admin peut supprimer les directeurs
		if target.role == User.Role.DIRECTOR:
			if current_user.role != User.Role.SUPERADMIN:
				return Response(
					{'detail': 'Seul le super-admin peut supprimer un directeur.'},
					status=status.HTTP_403_FORBIDDEN
				)
		# Le secrétaire peut supprimer uniquement les parents de sa propre école
		elif current_user.role == User.Role.SECRETARY:
			if target.role != User.Role.PARENT:
				return Response(
					{'detail': 'Le secrétaire peut uniquement supprimer des parents.'},
					status=status.HTTP_403_FORBIDDEN
				)
			if target.school_id != current_user.school_id:
				return Response(
					{'detail': 'Vous ne pouvez pas supprimer un parent d\'une autre école.'},
					status=status.HTTP_403_FORBIDDEN
				)
		# Un directeur peut supprimer les utilisateurs de sa propre école
		elif current_user.role == User.Role.DIRECTOR:
			if target.school_id != current_user.school_id:
				return Response(
					{'detail': 'Vous ne pouvez pas supprimer un utilisateur d\'une autre école.'},
					status=status.HTTP_403_FORBIDDEN
				)
		elif current_user.role == User.Role.SUPERADMIN:
			pass  # autorisé
		else:
			return Response({'detail': 'Permission insuffisante.'}, status=status.HTTP_403_FORBIDDEN)

		phone = target.phone
		target_name = target.full_name
		target_id = target.id
		target_role = target.role
		from django.db.models import ProtectedError
		try:
			target.delete()
		except ProtectedError:
			return Response(
				{'detail': 'Impossible de supprimer ce parent : il a des élèves inscrits. Supprimez d\'abord ses élèves.'},
				status=status.HTTP_400_BAD_REQUEST
			)
		ActivityLog.objects.create(
			user=current_user,
			school_id=getattr(current_user, 'school_id', None),
			action=ActivityLog.Action.DELETE,
			target_type='user',
			target_id=target_id,
			target_name=target_name,
			detail=f'a supprimé le compte {target_role} "{target_name}"',
			ip_address=_get_client_ip(request),
		)
		return Response(
			{'detail': f'Utilisateur {phone} supprimé avec succès.'},
			status=status.HTTP_204_NO_CONTENT
		)


class PasswordResetViewSet(viewsets.ViewSet):
	permission_classes = [AllowAny]

	@action(detail=False, methods=['post'], url_path='request')
	def request_reset(self, request):
		serializer = PasswordResetRequestSerializer(data=request.data)
		serializer.is_valid(raise_exception=True)
		phone = serializer.validated_data['phone']

		if not User.objects.filter(phone=phone, is_active=True).exists():
			return Response({'detail': 'If this phone exists, an OTP has been sent.'}, status=status.HTTP_200_OK)

		send_password_reset_otp(phone)
		return Response({'detail': 'OTP sent.'}, status=status.HTTP_200_OK)

	@action(detail=False, methods=['post'], url_path='verify-otp')
	def verify_otp(self, request):
		serializer = PasswordResetRequestSerializer(data=request.data)
		serializer.is_valid(raise_exception=True)
		phone = serializer.validated_data['phone']
		code = request.data.get('code', '').strip()

		if not code:
			return Response({'detail': 'Le code est requis.'}, status=status.HTTP_400_BAD_REQUEST)

		valid, error_msg = check_password_reset_otp(phone=phone, code=code)
		if not valid:
			return Response({'detail': error_msg}, status=status.HTTP_400_BAD_REQUEST)

		return Response({'detail': 'Code valide.'}, status=status.HTTP_200_OK)

	@action(detail=False, methods=['post'], url_path='confirm')
	def confirm_reset(self, request):
		serializer = PasswordResetConfirmSerializer(data=request.data)
		serializer.is_valid(raise_exception=True)
		phone = serializer.validated_data['phone']
		code = serializer.validated_data['code']
		new_password = serializer.validated_data['new_password']

		verified, error_msg = verify_password_reset_otp(phone=phone, code=code)
		if not verified:
			return Response({'detail': error_msg}, status=status.HTTP_400_BAD_REQUEST)

		try:
			user = User.objects.get(phone=phone, is_active=True)
		except User.DoesNotExist:
			return Response({'detail': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

		user.set_password(new_password)
		user.save(update_fields=['password'])
		return Response({'detail': 'Password reset successful.'}, status=status.HTTP_200_OK)
