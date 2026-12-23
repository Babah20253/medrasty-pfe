from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from accounts.models import (
    DirectorProfile,
    ParentProfile,
    SecretaryProfile,
    SupervisorProfile,
    TeacherProfile,
    User,
)
from accounts.phone_validators import validate_mauritanian_phone
from schools.models import School


class LoginSerializer(TokenObtainPairSerializer):
    username_field = User.USERNAME_FIELD

    def validate_phone(self, value):
        return validate_mauritanian_phone(value)

    def validate(self, attrs):
        data = super().validate(attrs)
        user = self.user
        data['role'] = user.role
        data['school_id'] = user.school_id
        school_type = None
        if user.school_id:
            from schools.models import School
            try:
                school_type = School.objects.values_list('school_type', flat=True).get(id=user.school_id)
            except School.DoesNotExist:
                pass
        data['school_type'] = school_type
        data['user'] = {
            'id': user.id,
            'phone': user.phone,
            'full_name': user.full_name,
            'profile_photo': user.profile_photo.url if user.profile_photo else None,
        }

        # Scope du secrétaire
        if user.role == User.Role.SECRETARY:
            try:
                sp = user.secretary_profile
                data['secretary_scope'] = {
                    'scope_type': sp.scope_type,
                    'is_general': sp.is_general,
                    'study_cycle_id': sp.study_cycle_id,
                    'study_cycle_name': sp.study_cycle.name if sp.study_cycle else None,
                    'school_cycle': sp.school_cycle,
                    'department_id': sp.department_id,
                    'department_name': sp.department.name if sp.department else None,
                    'specialty_id': sp.specialty_id,
                    'specialty_name': sp.specialty.name if sp.specialty else None,
                    'scope_display': sp.get_scope_display(),
                }
            except Exception:
                data['secretary_scope'] = None
        else:
            data['secretary_scope'] = None

        return data


class UserSerializer(serializers.ModelSerializer):
    school_id = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'phone',
            'full_name',
            'role',
            'profile_photo',
            'is_active',
            'school_id',
            'created_at',
            'updated_at',
        ]

    def get_school_id(self, obj):
        return obj.school_id


class UserCreateSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=8)
    password = serializers.CharField(write_only=True, min_length=6)
    role = serializers.ChoiceField(choices=User.Role.choices)
    school_id = serializers.IntegerField(required=False)
    full_name = serializers.CharField(max_length=255, required=False, allow_blank=True)
    profile_photo = serializers.ImageField(required=False, allow_null=True)
    # Champs scope secrétaire (ignorés pour les autres rôles)
    scope_type = serializers.ChoiceField(
        choices=[('general', 'Général'), ('specialized', 'Spécialisé')],
        required=False, default='general',
    )
    study_cycle_id = serializers.IntegerField(required=False, allow_null=True)
    school_cycle = serializers.CharField(max_length=20, required=False, allow_null=True, allow_blank=True)
    department_id = serializers.IntegerField(required=False, allow_null=True)
    specialty_id = serializers.IntegerField(required=False, allow_null=True)

    def validate_phone(self, value):
        return validate_mauritanian_phone(value)

    def validate(self, attrs):
        request = self.context['request']
        creator = request.user
        role = attrs['role']

        # Super-admin: peut SEULEMENT créer des directeurs
        if creator.role == User.Role.SUPERADMIN:
            if role != User.Role.DIRECTOR:
                raise serializers.ValidationError(
                    {'role': 'Super-admin peut seulement créer des directeurs.'}
                )
        # Directeur: peut créer secrétaires et autres
        elif creator.role == User.Role.DIRECTOR:
            allowed = {User.Role.SECRETARY, User.Role.TEACHER, User.Role.SUPERVISOR, User.Role.PARENT}
            if role not in allowed:
                raise serializers.ValidationError(
                    {'role': f'Directeur peut seulement créer: {", ".join(allowed)}'}
                )
        # Secrétaire: peut créer enseignants, superviseurs, parents
        elif creator.role == User.Role.SECRETARY:
            allowed = {User.Role.TEACHER, User.Role.SUPERVISOR, User.Role.PARENT}
            if role not in allowed:
                raise serializers.ValidationError(
                    {'role': f'Secrétaire peut seulement créer: {", ".join(allowed)}'}
                )
        else:
            raise serializers.ValidationError({'role': 'Vous ne pouvez pas créer d\'utilisateurs.'})

        if User.objects.filter(phone=attrs['phone']).exists():
            raise serializers.ValidationError({'phone': 'Ce numéro de téléphone existe déjà.'})

        if creator.role == User.Role.SUPERADMIN:
            school_id = attrs.get('school_id')
            if not school_id:
                raise serializers.ValidationError(
                    {'school_id': 'school_id est requis pour créer un directeur.'}
                )
            try:
                attrs['school'] = School.objects.get(id=school_id)
            except School.DoesNotExist as exc:
                raise serializers.ValidationError({'school_id': 'Cette école n\'existe pas.'}) from exc
        else:
            if creator.school_id is None:
                raise serializers.ValidationError('Vous n\'êtes pas lié à une école.')
            attrs['school'] = School.objects.get(id=creator.school_id)

        # Validation du scope secrétaire
        if role == User.Role.SECRETARY and attrs.get('scope_type') == 'specialized':
            from academics.models import UniversityDepartment, DepartmentSpecialty, StudyCycle
            school = attrs['school']
            study_cycle_id = attrs.get('study_cycle_id')
            school_cycle = attrs.get('school_cycle')
            department_id = attrs.get('department_id')
            specialty_id = attrs.get('specialty_id')

            if not any([study_cycle_id, school_cycle, department_id, specialty_id]):
                raise serializers.ValidationError(
                    {'scope_type': 'Un secrétaire spécialisé doit avoir study_cycle_id, school_cycle, department_id ou specialty_id.'}
                )

            if study_cycle_id:
                if not StudyCycle.objects.filter(id=study_cycle_id).exists():
                    raise serializers.ValidationError(
                        {'study_cycle_id': 'Ce cycle n\'existe pas.'}
                    )

            if department_id:
                if not UniversityDepartment.objects.filter(id=department_id, university=school).exists():
                    raise serializers.ValidationError(
                        {'department_id': 'Ce département n\'existe pas ou n\'appartient pas à cette école.'}
                    )

            if specialty_id:
                if not DepartmentSpecialty.objects.filter(id=specialty_id, department__university=school).exists():
                    raise serializers.ValidationError(
                        {'specialty_id': 'Cette spécialité n\'existe pas ou n\'appartient pas à cette école.'}
                    )

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        role = validated_data['role']
        school = validated_data['school']
        full_name = validated_data.get('full_name', '')
        
        user = User.objects.create_user(
            phone=validated_data['phone'],
            password=validated_data['password'],
            role=role,
            full_name=full_name,
            profile_photo=validated_data.get('profile_photo'),
        )

        if role == User.Role.DIRECTOR:
            DirectorProfile.objects.create(user=user, school=school)
        elif role == User.Role.SECRETARY:
            scope_type = validated_data.get('scope_type', 'general')
            study_cycle_id = validated_data.get('study_cycle_id') or None
            school_cycle = validated_data.get('school_cycle') or None
            department_id = validated_data.get('department_id')
            specialty_id = validated_data.get('specialty_id')
            SecretaryProfile.objects.create(
                user=user, school=school,
                scope_type=scope_type,
                study_cycle_id=study_cycle_id,
                school_cycle=school_cycle,
                department_id=department_id,
                specialty_id=specialty_id,
            )
        elif role == User.Role.TEACHER:
            TeacherProfile.objects.create(user=user, school=school)
        elif role == User.Role.SUPERVISOR:
            SupervisorProfile.objects.create(user=user, school=school)
        elif role == User.Role.PARENT:
            ParentProfile.objects.create(user=user, school=school)

        return user


class PasswordResetRequestSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=8)

    def validate_phone(self, value):
        return validate_mauritanian_phone(value)


class PasswordResetConfirmSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=8)
    code = serializers.CharField(max_length=6)
    new_password = serializers.CharField(write_only=True, min_length=6)

    def validate_phone(self, value):
        return validate_mauritanian_phone(value)
