from datetime import date

from django.db import transaction
from django.utils import timezone

from academics.models import AcademicYear


def _window_for_today(today):
	"""Return the active academic year name and date window for Mauritania calendar.

	Academic year runs from 1 October to 31 July.
	August and September are inter-session months (no active academic year).
	"""
	if today.month >= 10:
		start_year = today.year
		return (
			f'{start_year}/{start_year + 1}',
			date(start_year, 10, 1),
			date(start_year + 1, 7, 31),
		)
	if today.month <= 7:
		start_year = today.year - 1
		return (
			f'{start_year}/{start_year + 1}',
			date(start_year, 10, 1),
			date(start_year + 1, 7, 31),
		)
	return (None, None, None)


@transaction.atomic
def sync_school_academic_year(school, today=None):
	"""Synchronize active academic year in realtime for a single school."""
	today = today or timezone.localdate()
	active_name, start_date, end_date = _window_for_today(today)

	# August/September: close current year and prepare next one as inactive.
	if active_name is None:
		AcademicYear.objects.filter(school=school, is_active=True).update(is_active=False)
		next_name = f'{today.year}/{today.year + 1}'
		AcademicYear.objects.get_or_create(
			school=school,
			name=next_name,
			defaults={
				'start_date': date(today.year, 10, 1),
				'end_date': date(today.year + 1, 7, 31),
				'is_active': False,
			},
		)
		return

	# Avoid unique-active constraint conflicts when switching to a new year.
	AcademicYear.objects.filter(school=school, is_active=True).update(is_active=False)

	academic_year, created = AcademicYear.objects.get_or_create(
		school=school,
		name=active_name,
		defaults={
			'start_date': start_date,
			'end_date': end_date,
			'is_active': True,
		},
	)
	if not created and (academic_year.start_date != start_date or academic_year.end_date != end_date):
		academic_year.start_date = start_date
		academic_year.end_date = end_date
		academic_year.save(update_fields=['start_date', 'end_date'])

	AcademicYear.objects.filter(school=school).exclude(pk=academic_year.pk).update(is_active=False)
	if not academic_year.is_active:
		academic_year.is_active = True
		academic_year.save(update_fields=['is_active'])
