from django.conf import settings
from django.db import transaction
from rest_framework import serializers

from accounts.models import DirectorProfile, User
from accounts.phone_validators import validate_mauritanian_phone
from schools.models import School, SchoolDocument


LEGACY_SCHOOL_TYPES = {'primary', 'college', 'high_school'}


def normalize_school_type(value):
    if not value:
        return value
    normalized = str(value).strip().lower()
    if normalized in LEGACY_SCHOOL_TYPES:
        return School.SchoolType.SCHOOL
    if normalized in {School.SchoolType.SCHOOL, School.SchoolType.UNIVERSITY}:
        return normalized
    return value


class SchoolSerializer(serializers.ModelSerializer):
    school_type = serializers.SerializerMethodField()
    type = serializers.SerializerMethodField()
    director = serializers.SerializerMethodField()

    class Meta:
        model = School
        fields = [
            'id',
            'name',
            'code',
            'address',
            'phone',
            'logo',
            'school_type',
            'type',
            'is_active',
            'created_at',
            'updated_at',
            'director',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_director(self, obj):
        profile = obj.directors.select_related('user').first()
        if not profile:
            return None
        return {
            'id': profile.user.id,
            'full_name': profile.user.full_name,
            'phone': profile.user.phone,
        }

    def validate_phone(self, value):
        if value in ('', None):
            return value
        return validate_mauritanian_phone(value)

    def _normalized_school_type(self, obj):
        return normalize_school_type(obj.school_type)

    def get_school_type(self, obj):
        return self._normalized_school_type(obj)

    def get_type(self, obj):
        return self._normalized_school_type(obj)


class SchoolDocumentSerializer(serializers.ModelSerializer):
    document_type_display = serializers.CharField(source='get_document_type_display', read_only=True)
    school_name = serializers.CharField(source='school.name', read_only=True)

    class Meta:
        model = SchoolDocument
        fields = [
            'id',
            'school',
            'school_name',
            'document_type',
            'document_type_display',
            'label',
            'file',
            'uploaded_at',
        ]
        read_only_fields = ['id', 'uploaded_at']
        extra_kwargs = {
            'label': {'required': False, 'allow_blank': True},
        }


class SchoolCreateWithDirectorSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=255)
    code = serializers.CharField(max_length=50)
    address = serializers.CharField()
    phone = serializers.CharField(max_length=8, required=False, allow_blank=True)
    logo = serializers.CharField(max_length=500, required=False, allow_blank=True)
    school_type = serializers.CharField(required=False)
    type = serializers.CharField(required=False)
    director_name = serializers.CharField(max_length=255)
    director_phone = serializers.CharField(max_length=8)
    director_password = serializers.CharField(write_only=True, min_length=6)

    def validate_name(self, value):
        if School.objects.filter(name=value).exists():
            raise serializers.ValidationError('School name already exists.')
        return value

    def validate_phone(self, value):
        if value in ('', None):
            return value
        return validate_mauritanian_phone(value)

    def validate_logo(self, value):
        # Un chemin deja servi ("/media/logos/x.png") est ramene au nom stocke
        # ("logos/x.png"), sinon l'URL renvoyee devient "/media/media/...".
        if value and value.startswith(settings.MEDIA_URL):
            value = value[len(settings.MEDIA_URL):]
        return value

    def validate_code(self, value):
        if School.objects.filter(code=value).exists():
            raise serializers.ValidationError('School code already exists.')
        return value

    def validate_director_phone(self, value):
        value = validate_mauritanian_phone(value)
        if User.objects.filter(phone=value).exists():
            raise serializers.ValidationError('Director phone already exists.')
        return value

    def validate(self, attrs):
        explicit_type = normalize_school_type(attrs.pop('type', None))
        explicit_school_type = normalize_school_type(attrs.get('school_type'))

        allowed_types = {School.SchoolType.SCHOOL, School.SchoolType.UNIVERSITY}
        if explicit_type and explicit_type not in allowed_types:
            raise serializers.ValidationError({'type': 'type must be either university or school.'})
        if explicit_school_type and explicit_school_type not in allowed_types:
            raise serializers.ValidationError({'school_type': 'school_type must be either university or school.'})

        if explicit_type and explicit_school_type and explicit_type != explicit_school_type:
            raise serializers.ValidationError({'type': 'type and school_type must match when both are provided.'})

        attrs['school_type'] = explicit_type or explicit_school_type or School.SchoolType.SCHOOL
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        school = School.objects.create(
            name=validated_data['name'],
            code=validated_data['code'],
            address=validated_data['address'],
            phone=validated_data.get('phone', ''),
            logo=validated_data.get('logo') or None,
            school_type=validated_data['school_type'],
        )

        director_user = User.objects.create_user(
            phone=validated_data['director_phone'],
            password=validated_data['director_password'],
            role=User.Role.DIRECTOR,
            full_name=validated_data['director_name'],
        )
        DirectorProfile.objects.create(user=director_user, school=school)
        return school
