from rest_framework import serializers


def validate_mauritanian_phone(value: str) -> str:
    phone = (value or '').strip()
    if not phone.isdigit():
        raise serializers.ValidationError('Le numéro doit contenir uniquement des chiffres.')
    if len(phone) != 8:
        raise serializers.ValidationError('Le numéro doit contenir exactement 8 chiffres.')
    if phone[0] not in {'2', '3', '4'}:
        raise serializers.ValidationError('Le numéro doit commencer par 2, 3 ou 4.')
    return phone
