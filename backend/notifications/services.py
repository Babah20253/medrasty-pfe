from datetime import timedelta
from random import randint

import requests as http_requests
from django.conf import settings
from django.db.models import Q
from django.utils import timezone

from academics.models import Student
from accounts.models import User
from schools.models import School
from notifications.models import OTPCode, SMSLog


def _generate_code():
    return f'{randint(100000, 999999)}'


def _format_phone_for_chinguisoft(phone):
    """Strip country prefix if present — Chinguisoft expects 8-digit local number."""
    phone = str(phone).strip().replace(' ', '')
    if phone.startswith('+222'):
        phone = phone[4:]
    elif phone.startswith('222') and len(phone) == 11:
        phone = phone[3:]
    return phone


def _send_sms_via_chinguisoft(phone, code):
    """Call Chinguisoft API. Returns (actual_code_sent: str|None, error_message: str|None)."""
    local_phone = _format_phone_for_chinguisoft(phone)
    url = f"https://chinguisoft.com/api/sms/validation/{settings.CHINGUISOFT_VALIDATION_KEY}"
    try:
        response = http_requests.post(
            url,
            json={'phone': local_phone, 'lang': 'fr', 'code': str(code)},
            headers={'Validation-token': settings.CHINGUISOFT_VALIDATION_TOKEN},
            timeout=10,
        )
        if response.status_code == 200:
            data = response.json()
            # Use the code Chinguisoft actually sent (may differ from what we requested)
            actual_code = str(data.get('code', code))
            return actual_code, None
        return None, response.text
    except Exception as e:
        return None, str(e)


def send_password_reset_otp(phone):
    code = _generate_code()
    expires_at = timezone.now() + timedelta(minutes=10)

    actual_code, error = _send_sms_via_chinguisoft(phone, code)
    final_code = actual_code if actual_code else code

    otp = OTPCode.objects.create(
        phone=phone,
        code=final_code,
        purpose=OTPCode.Purpose.PASSWORD_RESET,
        expires_at=expires_at,
    )
    SMSLog.objects.create(
        phone=phone,
        message=f'Code de réinitialisation MEDRASTY : {final_code}',
        purpose=SMSLog.Purpose.OTP,
        status=SMSLog.Status.SENT if actual_code else SMSLog.Status.FAILED,
        sent_at=timezone.now(),
    )
    return otp


def send_phone_change_otp(new_phone):
    code = _generate_code()
    expires_at = timezone.now() + timedelta(minutes=5)

    actual_code, error = _send_sms_via_chinguisoft(new_phone, code)
    final_code = actual_code if actual_code else code

    otp = OTPCode.objects.create(
        phone=new_phone,
        code=final_code,
        purpose=OTPCode.Purpose.PHONE_CHANGE,
        expires_at=expires_at,
    )
    SMSLog.objects.create(
        phone=new_phone,
        message=f'Code de changement de numéro MEDRASTY : {final_code}',
        purpose=SMSLog.Purpose.OTP,
        status=SMSLog.Status.SENT if actual_code else SMSLog.Status.FAILED,
        sent_at=timezone.now(),
    )
    return otp


def verify_phone_change_otp(new_phone, code):
    otp = (
        OTPCode.objects.filter(
            phone=new_phone,
            code=code,
            purpose=OTPCode.Purpose.PHONE_CHANGE,
            is_used=False,
            expires_at__gt=timezone.now(),
        )
        .order_by('-created_at')
        .first()
    )
    if not otp:
        return False
    otp.is_used = True
    otp.save(update_fields=['is_used'])
    return True


def check_password_reset_otp(phone, code):
    """Vérifie le code sans le consommer — pour la pré-vérification avant reset."""
    otp = (
        OTPCode.objects.filter(
            phone=phone,
            code=code,
            purpose=OTPCode.Purpose.PASSWORD_RESET,
        )
        .order_by('-created_at')
        .first()
    )
    if not otp:
        return False, 'Code incorrect.'
    if otp.is_used:
        return False, 'Ce code a déjà été utilisé.'
    if otp.expires_at <= timezone.now():
        return False, 'Code expiré. Demandez un nouveau code.'
    return True, None


def verify_password_reset_otp(phone, code):
    # Check if code exists at all (regardless of expiry/used)
    any_otp = (
        OTPCode.objects.filter(
            phone=phone,
            code=code,
            purpose=OTPCode.Purpose.PASSWORD_RESET,
        )
        .order_by('-created_at')
        .first()
    )
    if not any_otp:
        return False, 'Code incorrect.'
    if any_otp.is_used:
        return False, 'Ce code a déjà été utilisé.'
    if any_otp.expires_at <= timezone.now():
        return False, 'Code expiré. Demandez un nouveau code.'

    any_otp.is_used = True
    any_otp.save(update_fields=['is_used'])
    return True, None


def _apply_school_filters(qs, filters):
    school_cycle = filters.get('school_cycle')
    level = filters.get('level')
    school_class = filters.get('school_class')
    student = filters.get('student')

    if school_cycle:
        qs = qs.filter(current_class__level__school_cycle=school_cycle)
    if level:
        qs = qs.filter(current_class__level=level)
    if school_class:
        qs = qs.filter(current_class=school_class)
    if student:
        qs = qs.filter(pk=student.pk)
    return qs


def _apply_university_filters(qs, filters):
    department = filters.get('department')
    specialty = filters.get('specialty')
    cycle = filters.get('cycle')
    cycle_level = filters.get('cycle_level')
    school_class = filters.get('school_class')
    student = filters.get('student')

    if department:
        qs = qs.filter(current_class__department=department)
    if specialty:
        qs = qs.filter(Q(specialty=specialty) | Q(current_class__specialty=specialty))
    if cycle:
        qs = qs.filter(current_class__cycle=cycle)
    if cycle_level:
        qs = qs.filter(current_class__cycle_level=cycle_level)
    if school_class:
        qs = qs.filter(current_class=school_class)
    if student:
        qs = qs.filter(pk=student.pk)
    return qs


def resolve_target_students(*, school, filters):
    students = Student.objects.select_related(
        'parent__user',
        'current_class',
        'current_class__level',
        'current_class__department',
        'current_class__specialty',
        'current_class__cycle',
        'current_class__cycle_level',
    ).filter(
        school=school,
        is_active=True,
    )

    if school.school_type == School.SchoolType.SCHOOL:
        students = _apply_school_filters(students, filters)
    else:
        students = _apply_university_filters(students, filters)

    return students.distinct().order_by('full_name')


def resolve_target_users(*, school, filters, target_audience):
    # Current user model has no dedicated student role. Deliver to linked user accounts.
    students = resolve_target_students(school=school, filters=filters)
    user_ids = students.values_list('parent__user_id', flat=True).distinct()
    users = User.objects.filter(id__in=user_ids, is_active=True).order_by('id')
    return students, users


def search_target_students(*, school, filters, query=''):
    students = resolve_target_students(school=school, filters=filters)
    if not query:
        return students

    query = query.strip()
    if not query:
        return students

    if school.school_type == School.SchoolType.UNIVERSITY:
        return students.filter(Q(full_name__icontains=query) | Q(registration_number__icontains=query))

    school_filter = Q(full_name__icontains=query)
    if query.isdigit():
        school_filter |= Q(call_number=int(query))
    return students.filter(school_filter)
