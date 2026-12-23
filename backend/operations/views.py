import io
from decimal import Decimal

from django.db import transaction
from django.db.models import Q
from django.http import FileResponse
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from academics.models import SchoolClass, StructuredSubject, Student, TeachingAssignment
from accounts.models import User
from activity_logs.models import ActivityLog
from activity_logs.mixins import _get_client_ip
from operations.models import Absence, AcademicStatus, Grade, Incident, ReportCard, ReportCardLine, SubjectCoefficient, UniversityReportCard, UniversityReportCardLine, UniversityReportCardModule
from operations.serializers import AbsenceSerializer, GradeSerializer, IncidentSerializer, ReportCardSerializer, SubjectCoefficientSerializer, UniversityReportCardSerializer
from schools.models import School



def _resolve_base_subject(assignment, structured_subject):
	"""Matière de base liée à une matière structurée.

	Le nom d'une matière n'est pas unique : get_or_create(name=...) plantait
	(MultipleObjectsReturned) dès qu'il existait deux matières homonymes.
	On réutilise celle de l'affectation, sinon la première du même nom.
	"""
	from academics.models import Subject
	if assignment is not None and assignment.subject_id:
		return assignment.subject
	existing = Subject.objects.filter(name=structured_subject.name).order_by('id').first()
	if existing is not None:
		return existing
	return Subject.objects.create(name=structured_subject.name, is_active=True)

class GradeViewSet(viewsets.ModelViewSet):
	serializer_class = GradeSerializer
	permission_classes = [IsAuthenticated]
	rattrapage_threshold = Decimal('10')
	grade_entry_fields = (
		('test_1', Grade.GradeType.TEST, Grade.TestNumber.FIRST),
		('test_2', Grade.GradeType.TEST, Grade.TestNumber.SECOND),
		('test_3', Grade.GradeType.TEST, Grade.TestNumber.THIRD),
		('exam', Grade.GradeType.EXAM, None),
	)

	def _teacher_class_ids(self, user, subject_id=None, structured_subject_id=None, academic_year_id=None):
		assignments = TeachingAssignment.objects.filter(teacher__user=user)
		if structured_subject_id:
			assignments = assignments.filter(structured_subject_id=structured_subject_id)
		elif subject_id:
			assignments = assignments.filter(subject_id=subject_id)
		if academic_year_id:
			assignments = assignments.filter(academic_year_id=academic_year_id)
		return assignments.values_list('school_class_id', flat=True).distinct()

	def _subject_grade_summary(self, student, subject_id, academic_year_id, period_id, is_university=False):
		grades = self.get_queryset().filter(
			student_id=student.id,
			subject_id=subject_id,
			academic_year_id=academic_year_id,
			period_id=period_id,
		)
		tests = [grade.value for grade in grades if grade.type == Grade.GradeType.TEST]
		exam = next((grade.value for grade in grades if grade.type == Grade.GradeType.EXAM), None)
		if is_university:
			test_1 = tests[0] if tests else None
			if test_1 is not None and exam is not None:
				subject_average = test_1 * Decimal('0.4') + exam * Decimal('0.6')
			elif test_1 is not None:
				subject_average = test_1
			elif exam is not None:
				subject_average = exam
			else:
				subject_average = None
		else:
			if tests and exam is not None:
				subject_average = (sum(tests) + exam) / (len(tests) + 1)
			elif tests:
				subject_average = sum(tests) / len(tests)
			elif exam is not None:
				subject_average = exam
			else:
				subject_average = None
		return {
			'test_average': round(float(sum(tests) / len(tests)), 2) if tests else None,
			'exam': round(float(exam), 2) if exam is not None else None,
			'subject_average': round(float(subject_average), 2) if subject_average is not None else None,
		}

	def _invalidate_school_report_card(self, student, academic_year_id, period_id, reason, extra_data=None):
		deleted_count, _ = ReportCard.objects.filter(
			student=student,
			academic_year_id=academic_year_id,
			period_id=period_id,
		).delete()
		payload = {
			'supported': True,
			'ready': False,
			'reason': reason,
			'invalidated': deleted_count > 0,
		}
		if extra_data:
			payload.update(extra_data)
		return payload

	def _invalidate_university_report_card(self, student, academic_year_id, period_id, reason, extra_data=None):
		deleted_count, _ = UniversityReportCard.objects.filter(
			student=student,
			academic_year_id=academic_year_id,
			period_id=period_id,
		).delete()
		payload = {
			'supported': True,
			'ready': False,
			'reason': reason,
			'invalidated': deleted_count > 0,
		}
		if extra_data:
			payload.update(extra_data)
		return payload

	def _recalculate_report_card(self, student, academic_year_id, period_id):
		if student.school.school_type == School.SchoolType.UNIVERSITY:
			return self._build_university_report_card(student, academic_year_id, period_id)
		return self._build_school_report_card(student, academic_year_id, period_id)

	def _recalculate_report_card_from_context(self, student_id, academic_year_id, period_id):
		try:
			student = Student.objects.select_related('school', 'current_class', 'academic_year', 'specialty').get(pk=student_id)
		except Student.DoesNotExist:
			return None
		return self._recalculate_report_card(student, academic_year_id, period_id)

	def _build_school_report_card(self, student, academic_year_id, period_id):
		if student.school.school_type != School.SchoolType.SCHOOL:
			return {'supported': False, 'ready': False}

		subject_ids = list(
			TeachingAssignment.objects.filter(
				school_class=student.current_class,
				academic_year_id=academic_year_id,
			)
			.values_list('subject_id', flat=True)
			.distinct()
		)
		if not subject_ids:
			return self._invalidate_school_report_card(
				student,
				academic_year_id,
				period_id,
				'No subjects assigned to this class for the academic year.',
			)

		grade_qs = Grade.objects.filter(
			student=student,
			subject_id__in=subject_ids,
			academic_year_id=academic_year_id,
			period_id=period_id,
		)
		grade_map = {sid: {'test_1': None, 'test_2': None, 'test_3': None, 'exam': None} for sid in subject_ids}
		for grade in grade_qs:
			if grade.type == Grade.GradeType.TEST and grade.test_number in Grade.TestNumber.values:
				grade_map[grade.subject_id][f'test_{grade.test_number}'] = grade.value
			elif grade.type == Grade.GradeType.EXAM:
				grade_map[grade.subject_id]['exam'] = grade.value

		coefficients = {
			coef.subject_id: coef.coefficient
			for coef in SubjectCoefficient.objects.filter(
				level=student.current_class.level,
				academic_year_id=academic_year_id,
				subject_id__in=subject_ids,
			)
		}

		missing_subject_ids = []
		lines_payload = []
		total_weighted = Decimal('0')
		total_coef = Decimal('0')

		for sid in subject_ids:
			values = grade_map[sid]
			tests = [v for v in [values['test_1'], values['test_2'], values['test_3']] if v is not None]
			exam = values['exam']
			coef = coefficients.get(sid)

			if not tests or exam is None or coef is None:
				missing_subject_ids.append(sid)
				continue

			test_average = sum(tests) / len(tests)
			subject_average = (sum(tests) + exam) / (len(tests) + 1)
			subject_status = AcademicStatus.AJOURNEE if subject_average < self.rattrapage_threshold else AcademicStatus.VALID
			total_weighted += subject_average * coef
			total_coef += coef
			lines_payload.append(
				{
					'subject_id': sid,
					'coefficient': coef,
					'test_1': values['test_1'],
					'test_2': values['test_2'],
					'test_3': values['test_3'],
					'exam': exam,
					'test_average': test_average,
					'subject_average': subject_average,
					'status': subject_status,
				}
			)

		if missing_subject_ids:
			return self._invalidate_school_report_card(
				student,
				academic_year_id,
				period_id,
				'Incomplete grades for one or more subjects.',
				extra_data={'missing_subject_ids': missing_subject_ids},
			)

		if total_coef == 0:
			return self._invalidate_school_report_card(
				student,
				academic_year_id,
				period_id,
				'No subject coefficients configured.',
			)

		general_average = total_weighted / total_coef
		report_status = AcademicStatus.AJOURNEE if general_average < self.rattrapage_threshold else AcademicStatus.VALID

		# Calcul du rang et de la taille de classe
		class_size = student.current_class.students.filter(academic_year_id=academic_year_id).count()
		better_count = ReportCard.objects.filter(
			school_class=student.current_class,
			academic_year_id=academic_year_id,
			period_id=period_id,
			is_complete=True,
			general_average__gt=round(general_average, 2),
		).exclude(student=student).count()
		rank = better_count + 1

		absences_count = student.absences.count()

		with transaction.atomic():
			report_card, _ = ReportCard.objects.update_or_create(
				student=student,
				academic_year_id=academic_year_id,
				period_id=period_id,
				defaults={
					'school_class': student.current_class,
					'cycle': student.current_class.level.get_school_cycle_display(),
					'level': student.current_class.level.name,
					'class_name': student.current_class.name,
					'general_average': round(general_average, 2),
					'rank': rank,
					'class_size': class_size,
					'absences_count': absences_count,
					'status': report_status,
					'is_complete': True,
				},
			)
			ReportCardLine.objects.filter(report_card=report_card).delete()
			ReportCardLine.objects.bulk_create(
				[
					ReportCardLine(
						report_card=report_card,
						subject_id=line['subject_id'],
						coefficient=line['coefficient'],
						test_1=line['test_1'],
						test_2=line['test_2'],
						test_3=line['test_3'],
						exam=line['exam'],
						test_average=round(line['test_average'], 2),
						subject_average=round(line['subject_average'], 2),
						status=line['status'],
					)
					for line in lines_payload
				]
			)

		return {
			'supported': True,
			'ready': True,
			'report_card': ReportCardSerializer(report_card).data,
		}

	def _build_university_report_card(self, student, academic_year_id, period_id):
		if student.school.school_type != School.SchoolType.UNIVERSITY:
			return {'supported': False, 'ready': False}

		specialty = student.specialty or student.current_class.specialty
		cycle_level = student.current_class.cycle_level

		if not specialty or not cycle_level:
			return self._invalidate_university_report_card(
				student,
				academic_year_id,
				period_id,
				'Student has no specialty or cycle_level configured.',
			)

		structured_subjects = list(
			StructuredSubject.objects.filter(
				mode=StructuredSubject.StructureMode.UNIVERSITY,
				specialty=specialty,
				level=cycle_level,
				period_id=period_id,
				is_active=True,
			).select_related('module')
		)
		if not structured_subjects:
			return self._invalidate_university_report_card(
				student,
				academic_year_id,
				period_id,
				'No curriculum (StructuredSubject) defined for this specialty/level/period.',
			)

		# Récupère les notes liées directement via structured_subject FK
		grades = Grade.objects.filter(
			student=student,
			academic_year_id=academic_year_id,
			period_id=period_id,
			structured_subject_id__in=[ss.id for ss in structured_subjects],
		)
		grade_map = {}
		for g in grades:
			ssid = g.structured_subject_id
			if ssid not in grade_map:
				grade_map[ssid] = {'devoir': None, 'compos': None}
			if g.type == Grade.GradeType.TEST:
				grade_map[ssid]['devoir'] = g.value
			elif g.type == Grade.GradeType.EXAM:
				grade_map[ssid]['compos'] = g.value

		missing_ids = [
			ss.id for ss in structured_subjects
			if grade_map.get(ss.id, {}).get('devoir') is None or grade_map.get(ss.id, {}).get('compos') is None
		]
		if missing_ids:
			return self._invalidate_university_report_card(
				student,
				academic_year_id,
				period_id,
				'Incomplete grades for one or more structured subjects.',
				extra_data={'missing_structured_subject_ids': missing_ids},
			)

		# Regrouper par module et calculer les moyennes
		module_groups = {}
		for ss in structured_subjects:
			key = ss.module_id or '__no_module__'
			if key not in module_groups:
				module_groups[key] = {'module': ss.module, 'subjects': []}
			entry = grade_map[ss.id]
			devoir = entry['devoir']
			compos = entry['compos']
			# Formule université: devoir * 0.4 + compos * 0.6
			subject_avg = devoir * Decimal('0.4') + compos * Decimal('0.6')
			module_groups[key]['subjects'].append({
				'structured_subject': ss,
				'devoir': devoir,
				'compos': compos,
				'subject_average': subject_avg,
				'status': AcademicStatus.RATTRAPAGE if subject_avg < self.rattrapage_threshold else AcademicStatus.VALID,
				'coefficient': ss.coefficient,
			})

		total_weighted = Decimal('0')
		total_coef = Decimal('0')
		module_payloads = []
		has_rattrapage = False
		for key, group in module_groups.items():
			mod_weighted = sum(s['subject_average'] * s['coefficient'] for s in group['subjects'])
			mod_coef = sum(s['coefficient'] for s in group['subjects'])
			mod_avg = mod_weighted / mod_coef if mod_coef else Decimal('0')
			module_status = AcademicStatus.RATTRAPAGE if any(
				s['status'] == AcademicStatus.RATTRAPAGE for s in group['subjects']
			) else AcademicStatus.VALID
			has_rattrapage = has_rattrapage or module_status == AcademicStatus.RATTRAPAGE
			total_weighted += mod_weighted
			total_coef += mod_coef
			module_payloads.append({
				'module': group['module'],
				'module_name': group['module'].name if group['module'] else 'Matières générales',
				'module_average': round(mod_avg, 2),
				'status': module_status,
				'subjects': group['subjects'],
			})

		general_average = total_weighted / total_coef if total_coef else None
		report_status = AcademicStatus.RATTRAPAGE if has_rattrapage else AcademicStatus.VALID
		school_class = student.current_class

		# Calcul du rang et de la taille de classe
		uni_class_size = school_class.students.filter(academic_year_id=academic_year_id).count()
		rounded_avg = round(general_average, 2) if general_average is not None else None
		uni_better_count = UniversityReportCard.objects.filter(
			school_class=school_class,
			academic_year_id=academic_year_id,
			period_id=period_id,
			is_complete=True,
			general_average__gt=rounded_avg,
		).exclude(student=student).count() if rounded_avg is not None else 0
		uni_rank = uni_better_count + 1 if rounded_avg is not None else None

		with transaction.atomic():
			report_card, _ = UniversityReportCard.objects.update_or_create(
				student=student,
				academic_year_id=academic_year_id,
				period_id=period_id,
				defaults={
					'school_class': school_class,
					'department_name': school_class.department.name if school_class.department else '',
					'specialty_name': specialty.name,
					'cycle_name': school_class.cycle.name if school_class.cycle else '',
					'level_name': cycle_level.name,
					'class_name': school_class.name,
					'general_average': rounded_avg,
					'rank': uni_rank,
					'class_size': uni_class_size,
					'status': report_status,
					'is_complete': True,
				},
			)
			UniversityReportCardModule.objects.filter(report_card=report_card).delete()
			for mp in module_payloads:
				mod_obj = UniversityReportCardModule.objects.create(
					report_card=report_card,
					module=mp['module'],
					module_name=mp['module_name'],
					module_average=mp['module_average'],
					status=mp['status'],
				)
				UniversityReportCardLine.objects.bulk_create([
					UniversityReportCardLine(
						module=mod_obj,
						structured_subject=s['structured_subject'],
						subject_name=s['structured_subject'].name,
						coefficient=s['coefficient'],
						devoir=s['devoir'],
						compos=s['compos'],
						subject_average=round(s['subject_average'], 2),
						status=s['status'],
					)
					for s in mp['subjects']
				])

		return {
			'supported': True,
			'ready': True,
			'report_card': UniversityReportCardSerializer(report_card).data,
		}

	def get_queryset(self):
		user = self.request.user
		qs = Grade.objects.select_related('student', 'subject', 'academic_year', 'period', 'entered_by').all().order_by('-created_at')
		if user.role == User.Role.SUPERADMIN:
			pass
		elif user.role == User.Role.PARENT:
			qs = qs.filter(student__parent__user=user)
		elif user.school_id is None:
			return Grade.objects.none()
		elif user.role == User.Role.TEACHER:
			qs = qs.filter(entered_by__user=user)
		else:
			qs = qs.filter(student__school_id=user.school_id)

		params = self.request.query_params
		period_id = params.get('period_id')
		academic_year_id = params.get('academic_year_id')
		student_id = params.get('student_id')
		structured_subject_id = params.get('structured_subject_id')
		subject_id = params.get('subject_id')

		if period_id:
			qs = qs.filter(period_id=period_id)
		if academic_year_id:
			qs = qs.filter(academic_year_id=academic_year_id)
		if student_id:
			qs = qs.filter(student_id=student_id)
		if structured_subject_id:
			qs = qs.filter(structured_subject_id=structured_subject_id)
		if subject_id:
			qs = qs.filter(subject_id=subject_id)

		return qs

	def create(self, request, *args, **kwargs):
		if request.user.role not in {User.Role.TEACHER, User.Role.SUPERADMIN}:
			return Response({'detail': 'Only teacher or superadmin can add grade.'}, status=status.HTTP_403_FORBIDDEN)
		return super().create(request, *args, **kwargs)

	def _send_grade_alert_if_needed(self, student, subject_id, structured_subject_id, academic_year_id, period_id):
		"""Envoie une notification au parent si l'élève est en danger d'échec."""
		try:
			from notifications.models import EventNotification
			is_university = student.school.school_type == School.SchoolType.UNIVERSITY

			grades = Grade.objects.filter(
				student=student,
				academic_year_id=academic_year_id,
				period_id=period_id,
			)
			if structured_subject_id:
				grades = grades.filter(structured_subject_id=structured_subject_id)
			elif subject_id:
				grades = grades.filter(subject_id=subject_id)

			tests = [g.value for g in grades if g.type == Grade.GradeType.TEST]
			exam = next((g.value for g in grades if g.type == Grade.GradeType.EXAM), None)

			# Déterminer le nom de la matière
			if structured_subject_id:
				from academics.models import StructuredSubject
				try:
					subject_name = StructuredSubject.objects.get(pk=structured_subject_id).name
				except StructuredSubject.DoesNotExist:
					subject_name = 'une matière'
			elif subject_id:
				from academics.models import Subject
				try:
					subject_name = Subject.objects.get(pk=subject_id).name
				except Exception:
					subject_name = 'une matière'
			else:
				subject_name = 'une matière'

			needed = None
			alert_msg = None

			if is_university:
				# Université: devoir * 0.4 + compos * 0.6 = 10
				if tests and exam is None:
					devoir = tests[0]
					needed = (Decimal('10') - devoir * Decimal('0.4')) / Decimal('0.6')
			else:
				# École: (somme_tests + exam) / (nb_tests + 1) = 10
				if tests and exam is None:
					needed = Decimal('10') * (len(tests) + 1) - sum(tests)

			if needed is None:
				return

			needed = round(float(needed), 2)

			current_avg = round(float(sum(tests) / len(tests)), 2)
			label_exam = 'la composition' if is_university else "l'examen"

			if needed > 20:
				alert_msg = (
					f"⚠️ {student.full_name} ne peut pas valider {subject_name} même avec 20/20 "
					f"à {label_exam}. Moyenne des devoirs : {current_avg}/20."
				)
			elif needed > 10:
				alert_msg = (
					f"⚠️ {student.full_name} est en danger d'échec en {subject_name}. "
					f"Moyenne des devoirs : {current_avg}/20. "
					f"Il lui faut {needed}/20 à {label_exam} pour réussir (seuil : 10/20)."
				)

			if alert_msg and hasattr(student, 'parent') and hasattr(student.parent, 'user'):
				# Éviter les doublons — ne pas ré-envoyer la même alerte
				already_sent = EventNotification.objects.filter(
					recipient=student.parent.user,
					student=student,
					category=EventNotification.Category.GRADE,
					metadata__subject_id=subject_id,
					metadata__period_id=period_id,
					metadata__alert=True,
				).exists()
				if not already_sent:
					EventNotification.objects.create(
						recipient=student.parent.user,
						student=student,
						category=EventNotification.Category.GRADE,
						title=f'Alerte résultats — {subject_name}',
						message=alert_msg,
						metadata={
							'subject_id': subject_id,
							'structured_subject_id': structured_subject_id,
							'period_id': period_id,
							'needed_score': needed,
							'alert': True,
						},
					)
		except Exception:
			pass

	def _log_grade_action(self, request, action_label, grade):
		try:
			from activity_logs.models import ActivityLog
			from activity_logs.mixins import _get_client_ip
			student = Student.objects.select_related('current_class').get(pk=grade.student_id)
			ActivityLog.objects.create(
				user=request.user,
				school_id=getattr(request.user, 'school_id', None),
				action=action_label,
				target_type='grade',
				target_id=grade.pk,
				target_name=student.full_name,
				detail=f'{action_label} une note pour {student.full_name}',
				school_class_id=student.current_class_id,
				metadata={
					'student_id': grade.student_id,
					'student_name': student.full_name,
					'type': grade.type,
					'value': float(grade.value) if grade.value is not None else None,
					'period_id': grade.period_id,
					'academic_year_id': grade.academic_year_id,
				},
				ip_address=_get_client_ip(request),
			)
		except Exception:
			pass

	def perform_create(self, serializer):
		grade = serializer.save()
		self._log_grade_action(self.request, ActivityLog.Action.CREATE, grade)
		self._recalculate_report_card_from_context(grade.student_id, grade.academic_year_id, grade.period_id)
		try:
			student = Student.objects.select_related('school', 'parent__user').get(pk=grade.student_id)
			self._send_grade_alert_if_needed(
				student, grade.subject_id, grade.structured_subject_id,
				grade.academic_year_id, grade.period_id,
			)
		except Exception:
			pass

	def perform_update(self, serializer):
		grade = serializer.save()
		self._log_grade_action(self.request, ActivityLog.Action.UPDATE, grade)
		self._recalculate_report_card_from_context(grade.student_id, grade.academic_year_id, grade.period_id)
		try:
			student = Student.objects.select_related('school', 'parent__user').get(pk=grade.student_id)
			self._send_grade_alert_if_needed(
				student, grade.subject_id, grade.structured_subject_id,
				grade.academic_year_id, grade.period_id,
			)
		except Exception:
			pass

	def perform_destroy(self, instance):
		student_id = instance.student_id
		academic_year_id = instance.academic_year_id
		period_id = instance.period_id
		instance.delete()
		if period_id is not None:
			self._recalculate_report_card_from_context(student_id, academic_year_id, period_id)

	@action(detail=False, methods=['get'], url_path='teacher-form-options')
	def teacher_form_options(self, request):
		if request.user.role != User.Role.TEACHER:
			return Response({'detail': 'Only teacher can access this endpoint.'}, status=status.HTTP_403_FORBIDDEN)

		academic_year_id = request.query_params.get('academic_year_id')

		assignments_qs = TeachingAssignment.objects.select_related(
			'school_class',
			'school_class__school',
			'school_class__cycle_level',
			'structured_subject',
			'academic_year',
		).filter(teacher__user=request.user)

		if academic_year_id:
			assignments_qs = assignments_qs.filter(academic_year_id=academic_year_id)

		from academics.models import LevelPeriod

		results = []
		for assignment in assignments_qs.order_by('school_class__name'):
			school_class = assignment.school_class
			structured_subject = assignment.structured_subject

			if structured_subject is None:
				continue

			cycle_level = school_class.cycle_level
			if cycle_level:
				periods = list(
					LevelPeriod.objects.filter(level=cycle_level)
					.order_by('order')
					.values('id', 'name', 'period_type', 'order')
				)
			else:
				periods = []

			results.append({
				'assignment_id': assignment.id,
				'academic_year': {
					'id': assignment.academic_year_id,
					'name': assignment.academic_year.name,
				},
				'school_class': {
					'id': school_class.id,
					'name': school_class.name,
					'school_type': school_class.school.school_type,
				},
				'structured_subject': {
					'id': structured_subject.id,
					'name': structured_subject.name,
					'coefficient': str(structured_subject.coefficient),
					'mode': structured_subject.mode,
				},
				'periods': periods,
			})

		return Response(results, status=status.HTTP_200_OK)

	@action(detail=False, methods=['get'], url_path='teacher-students')
	def teacher_students(self, request):
		if request.user.role not in {User.Role.TEACHER, User.Role.SUPERADMIN}:
			return Response({'detail': 'Only teacher or superadmin can search students.'}, status=status.HTTP_403_FORBIDDEN)

		query = request.query_params.get('q', '').strip()
		call_number = request.query_params.get('call_number')
		registration_number = request.query_params.get('registration_number', '').strip()
		subject_id = request.query_params.get('subject_id')
		structured_subject_id = request.query_params.get('structured_subject_id')
		academic_year_id = request.query_params.get('academic_year_id')

		if request.user.role == User.Role.TEACHER:
			class_ids = self._teacher_class_ids(request.user, subject_id=subject_id, structured_subject_id=structured_subject_id, academic_year_id=academic_year_id)
			students = Student.objects.select_related('current_class', 'academic_year').filter(current_class_id__in=class_ids)
		else:
			students = Student.objects.select_related('current_class', 'academic_year').all()
			if structured_subject_id:
				students = students.filter(current_class__teaching_assignments__structured_subject_id=structured_subject_id)
			elif subject_id:
				students = students.filter(current_class__teaching_assignments__subject_id=subject_id)
			if academic_year_id:
				students = students.filter(current_class__academic_year_id=academic_year_id)

		if query:
			name_or_identifier_filter = Q(full_name__icontains=query) | Q(registration_number__icontains=query)
			if query.isdigit():
				name_or_identifier_filter |= Q(call_number=int(query))
			students = students.filter(name_or_identifier_filter)

		if call_number not in [None, '']:
			if not str(call_number).isdigit():
				return Response({'detail': 'call_number must be a positive integer.'}, status=status.HTTP_400_BAD_REQUEST)
			students = students.filter(call_number=int(call_number))

		if registration_number:
			students = students.filter(registration_number__icontains=registration_number)

		students = students.order_by('full_name').distinct()
		return Response(
			[
				{
					'id': student.id,
					'full_name': student.full_name,
					'registration_number': student.registration_number,
					'call_number': student.call_number,
					'current_class_id': student.current_class_id,
					'current_class_name': student.current_class.name,
					'academic_year_id': student.academic_year_id,
					'academic_year_name': student.academic_year.name,
					'profile_photo': request.build_absolute_uri(student.profile_photo.url) if student.profile_photo else None,
				}
				for student in students[:20]
			],
			status=status.HTTP_200_OK,
		)

	@action(detail=False, methods=['post'], url_path='teacher-batch')
	def teacher_batch(self, request):
		if request.user.role != User.Role.TEACHER:
			return Response({'detail': 'Only teacher can submit grade batches.'}, status=status.HTTP_403_FORBIDDEN)

		student_id = request.data.get('student')
		subject_id = request.data.get('subject')
		structured_subject_id = request.data.get('structured_subject')
		academic_year_id = request.data.get('academic_year')
		period_id = request.data.get('period')
		if not student_id or not academic_year_id or not period_id:
			return Response(
				{'detail': 'student, academic_year and period are required.'},
				status=status.HTTP_400_BAD_REQUEST,
			)

		try:
			student = Student.objects.select_related('school', 'current_class', 'academic_year', 'specialty').get(pk=student_id)
		except Student.DoesNotExist:
			return Response({'detail': 'Student not found.'}, status=status.HTTP_404_NOT_FOUND)

		is_university = student.school.school_type == School.SchoolType.UNIVERSITY

		# --- Université: structured_subject obligatoire, subject dérivé ---
		if is_university:
			if not structured_subject_id:
				return Response(
					{'detail': 'structured_subject is required for university students.'},
					status=status.HTTP_400_BAD_REQUEST,
				)
			try:
				structured_subject = StructuredSubject.objects.select_related('module').get(pk=structured_subject_id)
			except StructuredSubject.DoesNotExist:
				return Response({'detail': 'StructuredSubject not found.'}, status=status.HTTP_404_NOT_FOUND)

			if any(request.data.get(field) not in [None, ''] for field in ['test_2', 'test_3']):
				return Response(
					{'detail': 'University grading supports only one test (devoir) and exam (compos).'},
					status=status.HTTP_400_BAD_REQUEST,
				)

			assignment = TeachingAssignment.objects.filter(
				teacher__user=request.user,
				school_class=student.current_class,
				academic_year_id=academic_year_id,
				structured_subject_id=structured_subject_id,
			).first()
			if not assignment:
				return Response(
					{'detail': f'No teaching assignment found for "{structured_subject.name}" in this class.'},
					status=status.HTTP_403_FORBIDDEN,
				)
			subject_id = _resolve_base_subject(assignment, structured_subject).id

		else:
			# École: structured_subject obligatoire (nouveau système)
			if not structured_subject_id and not subject_id:
				return Response(
					{'detail': 'structured_subject is required for school students.'},
					status=status.HTTP_400_BAD_REQUEST,
				)
			if structured_subject_id and not subject_id:
				try:
					structured_subject = StructuredSubject.objects.get(pk=structured_subject_id)
				except StructuredSubject.DoesNotExist:
					return Response({'detail': 'StructuredSubject not found.'}, status=status.HTTP_404_NOT_FOUND)
				assignment = TeachingAssignment.objects.filter(
					teacher__user=request.user,
					school_class=student.current_class,
					academic_year_id=academic_year_id,
					structured_subject_id=structured_subject_id,
				).first()
				if not assignment:
					return Response(
						{'detail': f'No teaching assignment found for this subject in this class.'},
						status=status.HTTP_403_FORBIDDEN,
					)
				subject_id = _resolve_base_subject(assignment, structured_subject).id
			else:
				structured_subject = None
				structured_subject_id = None

		created_grades = []
		with transaction.atomic():
			for field_name, grade_type, test_number in self.grade_entry_fields:
				value = request.data.get(field_name)
				if value in [None, '']:
					continue

				payload = {
					'student': student_id,
					'subject': subject_id,
					'academic_year': academic_year_id,
					'period': period_id,
					'type': grade_type,
					'value': value,
				}
				if test_number is not None:
					payload['test_number'] = test_number
				if structured_subject_id:
					payload['structured_subject'] = structured_subject_id

				lookup = {
					'student_id': student_id,
					'subject_id': subject_id,
					'academic_year_id': academic_year_id,
					'period_id': period_id,
					'type': grade_type,
					'test_number': test_number,
				}
				existing = Grade.objects.filter(**lookup).first()
				if existing:
					serializer = GradeSerializer(existing, data=payload, partial=True, context={'request': request})
				else:
					serializer = GradeSerializer(data=payload, context={'request': request})
				serializer.is_valid(raise_exception=True)
				created_grades.append(serializer.save())

		if not created_grades:
			return Response({'detail': 'At least one grade value is required.'}, status=status.HTTP_400_BAD_REQUEST)

		student = Student.objects.select_related('current_class', 'academic_year', 'specialty', 'school', 'parent__user').get(pk=student_id)
		summary = self._subject_grade_summary(student, subject_id, academic_year_id, period_id, is_university=is_university)

		report_card_status = self._recalculate_report_card(student, academic_year_id, period_id)
		self._send_grade_alert_if_needed(
			student, subject_id, structured_subject_id if is_university else (structured_subject_id if structured_subject_id else None),
			academic_year_id, period_id,
		)

		return Response(
			{
				'detail': 'Grades saved successfully.',
				'created_count': len(created_grades),
				'student_id': student.id,
				'subject_id': int(subject_id),
				'academic_year_id': int(academic_year_id),
				'period_id': int(period_id),
				'grade_summary': summary,
				'report_card_status': report_card_status,
				'grades': GradeSerializer(created_grades, many=True, context={'request': request}).data,
			},
			status=status.HTTP_201_CREATED,
		)

	@action(detail=False, methods=['get'], url_path='student/(?P<student_id>[^/.]+)/report-card')
	def student_report_card(self, request, student_id=None):
		academic_year_id = request.query_params.get('academic_year_id')
		period_id = request.query_params.get('period_id')
		if not academic_year_id or not period_id:
			return Response({'detail': 'academic_year_id and period_id are required.'}, status=status.HTTP_400_BAD_REQUEST)

		try:
			student = Student.objects.get(pk=student_id)
		except Student.DoesNotExist:
			return Response({'detail': 'Student not found.'}, status=status.HTTP_404_NOT_FOUND)

		if request.user.role not in {User.Role.SUPERADMIN} and student.school_id != request.user.school_id:
			if request.user.role == User.Role.PARENT and not student.parent.user == request.user:
				return Response({'detail': 'Access denied.'}, status=status.HTTP_403_FORBIDDEN)

		report_card = ReportCard.objects.filter(
			student=student,
			academic_year_id=academic_year_id,
			period_id=period_id,
		).first()
		if report_card is None:
			return Response({'detail': 'Report card not generated yet.'}, status=status.HTTP_404_NOT_FOUND)

		return Response(ReportCardSerializer(report_card).data, status=status.HTTP_200_OK)

	@action(detail=False, methods=['get'], url_path='student/(?P<student_id>[^/.]+)/university-report-card')
	def student_university_report_card(self, request, student_id=None):
		academic_year_id = request.query_params.get('academic_year_id')
		period_id = request.query_params.get('period_id')
		if not academic_year_id or not period_id:
			return Response({'detail': 'academic_year_id and period_id are required.'}, status=status.HTTP_400_BAD_REQUEST)

		try:
			student = Student.objects.get(pk=student_id)
		except Student.DoesNotExist:
			return Response({'detail': 'Student not found.'}, status=status.HTTP_404_NOT_FOUND)

		if request.user.role not in {User.Role.SUPERADMIN} and student.school_id != request.user.school_id:
			if request.user.role == User.Role.PARENT and not student.parent.user == request.user:
				return Response({'detail': 'Access denied.'}, status=status.HTTP_403_FORBIDDEN)

		student = Student.objects.select_related('school', 'current_class', 'academic_year', 'specialty').get(pk=student_id)
		result = self._build_university_report_card(student, academic_year_id, period_id)

		if not result.get('ready'):
			return Response({'detail': result.get('reason', 'University report card not generated yet.')}, status=status.HTTP_404_NOT_FOUND)

		report_card = UniversityReportCard.objects.filter(
			student=student,
			academic_year_id=academic_year_id,
			period_id=period_id,
		).first()
		if report_card is None:
			return Response({'detail': 'University report card not generated yet.'}, status=status.HTTP_404_NOT_FOUND)

		return Response(UniversityReportCardSerializer(report_card).data, status=status.HTTP_200_OK)

	def _build_school_bulletin_pdf(self, report_card):
		from reportlab.lib.pagesizes import A4
		from reportlab.lib import colors
		from reportlab.lib.units import cm
		from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
		from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
		from reportlab.lib.enums import TA_CENTER, TA_LEFT

		buf = io.BytesIO()
		doc = SimpleDocTemplate(buf, pagesize=A4, topMargin=1.5*cm, bottomMargin=1.5*cm,
								leftMargin=1.5*cm, rightMargin=1.5*cm)
		styles = getSampleStyleSheet()
		bold = ParagraphStyle('Bold', parent=styles['Normal'], fontName='Times-Bold')
		center = ParagraphStyle('Center', parent=styles['Normal'], alignment=TA_CENTER)
		center_bold = ParagraphStyle('CenterBold', parent=styles['Normal'], alignment=TA_CENTER, fontName='Times-Bold', fontSize=14)

		student = report_card.student
		elements = []

		# En-tête
		elements.append(Paragraph(student.school.name if hasattr(student, 'school') else '', center_bold))
		elements.append(Spacer(1, 0.3*cm))
		header_data = [
			[Paragraph(f'<b>Élève :</b> {report_card.student_name if hasattr(report_card, "student_name") else student.full_name}', styles['Normal']),
			 Paragraph(f'<b>Classe :</b> {report_card.class_name}', styles['Normal'])],
			[Paragraph(f'<b>Cycle :</b> {report_card.cycle}', styles['Normal']),
			 Paragraph(f'<b>Niveau :</b> {report_card.level}', styles['Normal'])],
			[Paragraph(f'<b>Période :</b> {report_card.period.name}', styles['Normal']),
			 Paragraph(f'<b>Année :</b> {report_card.academic_year.name}', styles['Normal'])],
		]
		header_table = Table(header_data, colWidths=[9*cm, 9*cm])
		header_table.setStyle(TableStyle([
			('BOX', (0,0), (-1,-1), 0.5, colors.grey),
			('INNERGRID', (0,0), (-1,-1), 0.25, colors.lightgrey),
			('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
			('TOPPADDING', (0,0), (-1,-1), 4),
			('BOTTOMPADDING', (0,0), (-1,-1), 4),
		]))
		elements.append(header_table)
		elements.append(Spacer(1, 0.5*cm))

		# Tableau des notes
		lines = list(report_card.lines.select_related('subject').all())
		has_test2 = any(l.test_2 is not None for l in lines)
		has_test3 = any(l.test_3 is not None for l in lines)

		col_headers = ['Matière', 'Coef', 'Test 1']
		if has_test2:
			col_headers.append('Test 2')
		if has_test3:
			col_headers.append('Test 3')
		col_headers += ['Examen', 'Moy. Tests', 'Moy. Matière']

		grade_data = [col_headers]
		for line in lines:
			row = [
				line.subject.name,
				str(line.coefficient),
				str(line.test_1) if line.test_1 is not None else '—',
			]
			if has_test2:
				row.append(str(line.test_2) if line.test_2 is not None else '—')
			if has_test3:
				row.append(str(line.test_3) if line.test_3 is not None else '—')
			row += [
				str(line.exam) if line.exam is not None else '—',
				str(line.test_average) if line.test_average is not None else '—',
				str(line.subject_average),
			]
			grade_data.append(row)

		col_count = len(col_headers)
		col_widths = [4*cm] + [18*cm / (col_count - 1)] * (col_count - 1)
		grade_table = Table(grade_data, colWidths=col_widths, repeatRows=1)
		grade_table.setStyle(TableStyle([
			('BACKGROUND', (0,0), (-1,0), colors.HexColor('#2c3e50')),
			('TEXTCOLOR', (0,0), (-1,0), colors.white),
			('FONTNAME', (0,0), (-1,0), 'Times-Bold'),
			('ALIGN', (0,0), (-1,-1), 'CENTER'),
			('ALIGN', (0,0), (0,-1), 'LEFT'),
			('BOX', (0,0), (-1,-1), 0.5, colors.grey),
			('INNERGRID', (0,0), (-1,-1), 0.25, colors.lightgrey),
			('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#f2f2f2')]),
			('TOPPADDING', (0,0), (-1,-1), 4),
			('BOTTOMPADDING', (0,0), (-1,-1), 4),
		]))
		elements.append(grade_table)
		elements.append(Spacer(1, 0.5*cm))

		# Pied de page
		rank_str = f'{report_card.rank} / {report_card.class_size}' if report_card.rank and report_card.class_size else 'N/A'
		footer_data = [
			[Paragraph(f'<b>Moyenne Générale :</b> {report_card.general_average} / 20', styles['Normal']),
			 Paragraph(f'<b>Rang :</b> {rank_str}', styles['Normal'])],
			[Paragraph(f'<b>Absences :</b> {report_card.absences_count}', styles['Normal']),
			 Paragraph(f'<b>Statut :</b> {report_card.get_status_display()}', styles['Normal'])],
		]
		footer_table = Table(footer_data, colWidths=[9*cm, 9*cm])
		footer_table.setStyle(TableStyle([
			('BOX', (0,0), (-1,-1), 0.5, colors.grey),
			('INNERGRID', (0,0), (-1,-1), 0.25, colors.lightgrey),
			('TOPPADDING', (0,0), (-1,-1), 4),
			('BOTTOMPADDING', (0,0), (-1,-1), 4),
		]))
		elements.append(footer_table)

		doc.build(elements)
		buf.seek(0)
		return buf

	def _build_university_releve_pdf(self, report_card):
		from reportlab.lib.pagesizes import A4
		from reportlab.lib import colors
		from reportlab.lib.units import cm
		from reportlab.platypus import (
			SimpleDocTemplate, Table, TableStyle, Paragraph,
			Spacer, HRFlowable, Image,
		)
		from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
		from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
		from datetime import date as dt_date
		import os

		buf = io.BytesIO()
		doc = SimpleDocTemplate(
			buf, pagesize=A4,
			topMargin=1.5*cm, bottomMargin=2*cm,
			leftMargin=2*cm, rightMargin=2*cm,
		)
		styles = getSampleStyleSheet()
		W = 17 * cm

		def ps(name, **kw):
			return ParagraphStyle(name, parent=styles['Normal'], **kw)

		s_n   = ps('n',   fontSize=9,  fontName='Times-Roman')
		s_b   = ps('b',   fontSize=9,  fontName='Times-Bold')
		s_r   = ps('r',   fontSize=9,  fontName='Times-Roman', alignment=TA_RIGHT)
		s_cb  = ps('cb',  fontSize=9,  fontName='Times-Bold',  alignment=TA_CENTER)
		s_th  = ps('th',  fontSize=8,  fontName='Times-Bold',  alignment=TA_CENTER)
		s_sub = ps('sub', fontSize=9,  fontName='Times-Roman', leftIndent=5)
		s_mod = ps('mod', fontSize=9,  fontName='Times-Bold',  leftIndent=4)
		s_ttl = ps('ttl', fontSize=13, fontName='Times-Bold',  alignment=TA_CENTER)

		student  = report_card.student
		school   = student.school
		today    = dt_date.today().strftime('%d/%m/%Y')
		elements = []

		# ── En-tête (nom école | logo | année + date) ─────────────────────────
		logo_cell = Paragraph('', ps('lc', fontName='Times-Roman', alignment=TA_CENTER))
		if school.logo:
			try:
				path = school.logo.path
				if os.path.exists(path):
					logo_cell = Image(path, width=3*cm, height=2*cm, kind='proportional')
			except Exception:
				pass

		hdr = Table([[
			Paragraph(
				f'<b>{school.name}</b><br/>'
				f'<font size="8">Service des Affaires Estudiantines</font>',
				s_n,
			),
			logo_cell,
			Paragraph(
				f'Année Universitaire : {report_card.academic_year.name}<br/>'
				f'Nouakchott, le {today}',
				s_r,
			),
		]], colWidths=[6.5*cm, 4*cm, 6.5*cm])
		hdr.setStyle(TableStyle([
			('VALIGN',        (0,0), (-1,-1), 'MIDDLE'),
			('TOPPADDING',    (0,0), (-1,-1), 0),
			('BOTTOMPADDING', (0,0), (-1,-1), 0),
		]))
		elements.append(hdr)
		elements.append(Spacer(1, 0.2*cm))
		elements.append(HRFlowable(width=W, thickness=1, color=colors.black))
		elements.append(Spacer(1, 0.6*cm))

		# ── Titre ─────────────────────────────────────────────────────────────
		elements.append(Paragraph('RELEVE DE NOTES', s_ttl))
		elements.append(Spacer(1, 0.6*cm))

		# ── Infos étudiant ────────────────────────────────────────────────────
		birth   = student.birth_date.strftime('%d/%m/%Y') if student.birth_date else '—'
		filiere = f'{report_card.level_name} {report_card.specialty_name}'.strip()

		info = Table([
			[Paragraph('Nom et prénom :', s_b),
			 Paragraph(student.full_name, s_b), '', ''],
			[Paragraph('Date et lieu de Naissance :', s_b),
			 Paragraph(birth, s_n),
			 Paragraph('A :', s_b),
			 Paragraph('—', s_n)],
			[Paragraph("Numéro d'inscription :", s_b),
			 Paragraph(student.registration_number or '—', s_n),
			 Paragraph('NNI :', s_b),
			 Paragraph(student.nni or '—', s_n)],
			[Paragraph('Filière :', s_b),
			 Paragraph(filiere, s_b), '', ''],
		], colWidths=[4.5*cm, 4.5*cm, 1.5*cm, 6.5*cm])
		info.setStyle(TableStyle([
			('VALIGN',        (0,0), (-1,-1), 'MIDDLE'),
			('TOPPADDING',    (0,0), (-1,-1), 2),
			('BOTTOMPADDING', (0,0), (-1,-1), 2),
			('SPAN',          (1,0), (3,0)),
			('SPAN',          (1,3), (3,3)),
		]))
		elements.append(info)
		elements.append(Spacer(1, 0.5*cm))

		# ── Tableau des notes ─────────────────────────────────────────────────
		# 7 colonnes : Libellé | CC | CF | Note Rattrapage | Note Finale | Crédit | Décisions
		period_name = report_card.period.name
		COL_W  = [5.5*cm, 1.9*cm, 1.9*cm, 1.9*cm, 1.9*cm, 1.5*cm, 2.4*cm]
		BG_MOD = colors.HexColor('#b0b0b0')
		BG_HDR = colors.HexColor('#c8c8c8')

		rows = [
			# Ligne 0 : Libellé (2 rows) | période (span 5 cols) | Décisions (2 rows)
			[Paragraph('Libellé de la Matière', s_th),
			 Paragraph(period_name, s_th), '', '', '', '',
			 Paragraph('Décisions', s_th)],
			# Ligne 1 : sous-colonnes
			['',
			 Paragraph('Contrôle\nContinu', s_th),
			 Paragraph('Contrôle\nFinal', s_th),
			 Paragraph('Note\nRattrapage', s_th),
			 Paragraph('Note Finale', s_th),
			 Paragraph('Crédit', s_th),
			 ''],
		]
		cmds = [
			('SPAN',          (1,0),  (5,0)),   # période span CC+CF+Rattrapage+NF+Crédit
			('SPAN',          (0,0),  (0,1)),   # Libellé span 2 lignes
			('SPAN',          (6,0),  (6,1)),   # Décisions span 2 lignes
			# Police Times New Roman pour tout le tableau
			('FONTNAME',      (0,0),  (-1,-1),  'Times-Roman'),
			# En-tête en gras
			('BACKGROUND',    (0,0),  (-1,1),   BG_HDR),
			('FONTNAME',      (0,0),  (-1,1),   'Times-Bold'),
			('FONTSIZE',      (0,0),  (-1,-1),  9),
			('ALIGN',         (0,0),  (-1,-1),  'CENTER'),
			('ALIGN',         (0,2),  (0,-1),   'LEFT'),
			('VALIGN',        (0,0),  (-1,-1),  'MIDDLE'),
			('TOPPADDING',    (0,0),  (-1,-1),  3),
			('BOTTOMPADDING', (0,0),  (-1,-1),  3),
			('BOX',           (0,0),  (-1,-1),  0.75, colors.black),
			('INNERGRID',     (0,0),  (-1,-1),  0.5,  colors.HexColor('#888888')),
		]

		ri         = 2
		total_cred = 0.0

		def _dec(status):
			return 'Validé' if status == 'valid' else ('Rattrapage' if status == 'rattrapage' else 'Ajourné')

		for mod in report_card.modules.prefetch_related('lines').all():
			mod_cred = 0.0
			for line in mod.lines.all():
				cc  = str(line.devoir)         if line.devoir         is not None else '—'
				cf  = str(line.compos)          if line.compos         is not None else '—'
				rat_val = getattr(line, 'rattrapage', None)
				rat = str(rat_val) if rat_val is not None else '—'
				nf  = str(line.subject_average) if line.subject_average is not None else '—'
				mod_cred += float(line.coefficient)
				rows.append([
					Paragraph(line.subject_name, s_sub),
					cc, cf, rat, nf,
					str(line.coefficient),
					_dec(line.status),
				])
				ri += 1

			# Ligne résumé module — fond gris, nom span 4 cols (0-3)
			mod_avg = str(round(float(mod.module_average), 2)) if mod.module_average is not None else '—'
			total_cred += mod_cred
			rows.append([
				Paragraph(mod.module_name, s_mod),
				'', '', '',
				Paragraph(f'<b>{mod_avg}</b>', s_cb),
				Paragraph(f'<b>{mod_cred:.1f}</b>', s_cb),
				Paragraph(f'<b>{_dec(mod.status)}</b>', s_cb),
			])
			cmds += [
				('SPAN',       (0,ri), (3,ri)),
				('BACKGROUND', (0,ri), (-1,ri), BG_MOD),
				('FONTNAME',   (0,ri), (-1,ri), 'Times-Bold'),
				('ALIGN',      (0,ri), (0,ri),  'LEFT'),
			]
			ri += 1

		# Ligne moyenne du semestre — libellé span cols 0-3, moyenne col 4, décision col 6
		gen_avg = str(round(float(report_card.general_average), 2)) if report_card.general_average else '—'
		gen_dec = _dec(report_card.status)
		rows.append([
			Paragraph('<b>Moyenne du semestre / 20</b>', s_cb),
			'', '', '',
			Paragraph(f'<b>{gen_avg}</b>', s_cb),
			'',
			Paragraph(f'<b>{gen_dec}</b>', s_cb),
		])
		cmds += [
			('SPAN',       (0,ri), (3,ri)),
			('BACKGROUND', (0,ri), (-1,ri), BG_HDR),
			('FONTNAME',   (0,ri), (-1,ri), 'Times-Bold'),
		]
		ri += 1

		# Ligne crédit total — libellé span cols 0-4, total col 5
		rows.append([
			Paragraph(f'<b>Crédit /{int(total_cred)}</b>', s_cb),
			'', '', '', '',
			Paragraph(f'<b>{total_cred:.1f}</b>', s_cb),
			'',
		])
		cmds += [
			('SPAN',       (0,ri), (4,ri)),
			('BACKGROUND', (0,ri), (-1,ri), BG_HDR),
			('FONTNAME',   (0,ri), (-1,ri), 'Times-Bold'),
		]

		t = Table(rows, colWidths=COL_W, repeatRows=2)
		t.setStyle(TableStyle(cmds))
		elements.append(t)
		elements.append(Spacer(1, 1*cm))

		# ── Footer ────────────────────────────────────────────────────────────
		ft = Table([[
			Paragraph(f'Décision du jury<br/>{period_name} : <b>{gen_dec}</b>', s_n),
			Paragraph('Pour le Directeur et P.O<br/>Le Directeur des études', s_r),
		]], colWidths=[8.5*cm, 8.5*cm])
		elements.append(ft)

		doc.build(elements)
		buf.seek(0)
		return buf

	@action(detail=False, methods=['get'], url_path='student/(?P<student_id>[^/.]+)/report-card/pdf')
	def student_report_card_pdf(self, request, student_id=None):
		academic_year_id = request.query_params.get('academic_year_id')
		period_id = request.query_params.get('period_id')
		if not academic_year_id or not period_id:
			return Response({'detail': 'academic_year_id and period_id are required.'}, status=status.HTTP_400_BAD_REQUEST)

		try:
			student = Student.objects.get(pk=student_id)
		except Student.DoesNotExist:
			return Response({'detail': 'Student not found.'}, status=status.HTTP_404_NOT_FOUND)

		if request.user.role not in {User.Role.SUPERADMIN} and student.school_id != request.user.school_id:
			if request.user.role == User.Role.PARENT and not student.parent.user == request.user:
				return Response({'detail': 'Access denied.'}, status=status.HTTP_403_FORBIDDEN)

		report_card = ReportCard.objects.select_related(
			'student__school', 'period', 'academic_year'
		).prefetch_related('lines__subject').filter(
			student=student,
			academic_year_id=academic_year_id,
			period_id=period_id,
		).first()
		if report_card is None:
			return Response({'detail': 'Report card not generated yet.'}, status=status.HTTP_404_NOT_FOUND)

		try:
			buf = self._build_school_bulletin_pdf(report_card)
		except ImportError:
			return Response({'detail': 'PDF generation library not available.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

		filename = f'bulletin_{student.full_name.replace(" ", "_")}_{report_card.period.name}.pdf'
		return FileResponse(buf, as_attachment=True, filename=filename, content_type='application/pdf')

	@action(detail=False, methods=['get'], url_path='student/(?P<student_id>[^/.]+)/university-report-card/pdf')
	def student_university_report_card_pdf(self, request, student_id=None):
		academic_year_id = request.query_params.get('academic_year_id')
		period_id = request.query_params.get('period_id')
		if not academic_year_id or not period_id:
			return Response({'detail': 'academic_year_id and period_id are required.'}, status=status.HTTP_400_BAD_REQUEST)

		try:
			student = Student.objects.select_related('school').get(pk=student_id)
		except Student.DoesNotExist:
			return Response({'detail': 'Student not found.'}, status=status.HTTP_404_NOT_FOUND)

		if request.user.role not in {User.Role.SUPERADMIN} and student.school_id != request.user.school_id:
			if request.user.role == User.Role.PARENT and not student.parent.user == request.user:
				return Response({'detail': 'Access denied.'}, status=status.HTTP_403_FORBIDDEN)

		report_card = UniversityReportCard.objects.select_related(
			'student__school', 'period', 'academic_year'
		).prefetch_related('modules__lines').filter(
			student=student,
			academic_year_id=academic_year_id,
			period_id=period_id,
		).first()
		if report_card is None:
			return Response({'detail': 'University report card not generated yet.'}, status=status.HTTP_404_NOT_FOUND)

		try:
			buf = self._build_university_releve_pdf(report_card)
		except ImportError:
			return Response({'detail': 'PDF generation library not available.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

		filename = f'releve_{student.full_name.replace(" ", "_")}_{report_card.period.name}.pdf'
		return FileResponse(buf, as_attachment=True, filename=filename, content_type='application/pdf')

	@action(detail=False, methods=['get'], url_path='teacher-class-gradebook')
	def teacher_class_gradebook(self, request):
		if request.user.role not in {User.Role.TEACHER, User.Role.SUPERADMIN}:
			return Response({'detail': 'Only teacher or superadmin can view class gradebook.'}, status=status.HTTP_403_FORBIDDEN)

		class_id = request.query_params.get('class_id')
		subject_id = request.query_params.get('subject_id')
		structured_subject_id = request.query_params.get('structured_subject_id')
		academic_year_id = request.query_params.get('academic_year_id')
		period_id = request.query_params.get('period_id')
		query = request.query_params.get('q', '').strip()
		call_number = request.query_params.get('call_number')
		registration_number = request.query_params.get('registration_number', '').strip()
		if not class_id or not (subject_id or structured_subject_id) or not academic_year_id or not period_id:
			return Response(
				{'detail': 'class_id, structured_subject_id (or subject_id), academic_year_id and period_id are required.'},
				status=status.HTTP_400_BAD_REQUEST,
			)

		school_class = SchoolClass.objects.select_related('school').filter(pk=class_id).first()
		if school_class is None:
			return Response({'detail': 'Class not found.'}, status=status.HTTP_404_NOT_FOUND)

		if request.user.role == User.Role.TEACHER:
			assignment_filter = dict(
				teacher__user=request.user,
				school_class_id=class_id,
				academic_year_id=academic_year_id,
			)
			if structured_subject_id:
				assignment_filter['structured_subject_id'] = structured_subject_id
			else:
				assignment_filter['subject_id'] = subject_id
			is_assigned = TeachingAssignment.objects.filter(**assignment_filter).exists()
			if not is_assigned:
				return Response({'detail': 'Teacher is not assigned to this class/subject/academic_year.'}, status=status.HTTP_403_FORBIDDEN)

		school_type = school_class.school.school_type
		students_qs = Student.objects.select_related('school', 'current_class').filter(
			current_class_id=class_id,
			academic_year_id=academic_year_id,
		)

		if query:
			if school_type == School.SchoolType.UNIVERSITY:
				query_filter = Q(full_name__icontains=query) | Q(registration_number__icontains=query)
			else:
				query_filter = Q(full_name__icontains=query)
				if query.isdigit():
					query_filter |= Q(call_number=int(query))
			students_qs = students_qs.filter(query_filter)

		if call_number not in [None, '']:
			if school_type != School.SchoolType.SCHOOL:
				return Response({'detail': 'call_number search is only available for school classes.'}, status=status.HTTP_400_BAD_REQUEST)
			if not str(call_number).isdigit():
				return Response({'detail': 'call_number must be a positive integer.'}, status=status.HTTP_400_BAD_REQUEST)
			students_qs = students_qs.filter(call_number=int(call_number))

		if registration_number:
			if school_type != School.SchoolType.UNIVERSITY:
				return Response({'detail': 'registration_number search is only available for university classes.'}, status=status.HTTP_400_BAD_REQUEST)
			students_qs = students_qs.filter(registration_number__icontains=registration_number)

		students = list(students_qs.order_by('full_name'))
		if not students:
			return Response(
				{
					'class_id': int(class_id),
					'subject_id': int(subject_id) if subject_id else None,
					'structured_subject_id': int(structured_subject_id) if structured_subject_id else None,
					'academic_year_id': int(academic_year_id),
					'period_id': int(period_id),
					'school_type': school_type,
					'form_fields': ['test_1', 'exam'] if school_type == School.SchoolType.UNIVERSITY else ['test_1', 'test_2', 'test_3', 'exam'],
					'rows': [],
				},
				status=status.HTTP_200_OK,
			)

		form_fields = ['test_1', 'exam'] if school_type == 'university' else ['test_1', 'test_2', 'test_3', 'exam']

		grade_filter = dict(
			student_id__in=[s.id for s in students],
			academic_year_id=academic_year_id,
			period_id=period_id,
		)
		if structured_subject_id:
			grade_filter['structured_subject_id'] = structured_subject_id
		else:
			grade_filter['subject_id'] = subject_id
		grade_qs = Grade.objects.filter(**grade_filter)
		grade_map = {s.id: {'test_1': None, 'test_2': None, 'test_3': None, 'exam': None} for s in students}
		for grade in grade_qs:
			if grade.type == Grade.GradeType.TEST and grade.test_number in Grade.TestNumber.values:
				grade_map[grade.student_id][f'test_{grade.test_number}'] = float(grade.value)
			elif grade.type == Grade.GradeType.EXAM:
				grade_map[grade.student_id]['exam'] = float(grade.value)

		rows = []
		for student in students:
			values = grade_map[student.id]
			visible_values = {k: values[k] for k in form_fields}
			has_any_value = any(v is not None for v in visible_values.values())
			rows.append(
				{
					'student_id': student.id,
					'student_name': student.full_name,
					'registration_number': student.registration_number,
					'call_number': student.call_number,
					'values': visible_values,
					'actions': {
						'can_add': not has_any_value,
						'can_edit': has_any_value,
					},
				}
			)

		return Response(
			{
				'class_id': int(class_id),
				'subject_id': int(subject_id) if subject_id else None,
				'structured_subject_id': int(structured_subject_id) if structured_subject_id else None,
				'academic_year_id': int(academic_year_id),
				'period_id': int(period_id),
				'school_type': school_type,
				'form_fields': form_fields,
				'rows': rows,
			},
			status=status.HTTP_200_OK,
		)

	@action(detail=False, methods=['get'], url_path='teacher-class-progress-cards')
	def teacher_class_progress_cards(self, request):
		if request.user.role not in {User.Role.TEACHER, User.Role.SUPERADMIN}:
			return Response({'detail': 'Only teacher or superadmin can view class progress cards.'}, status=status.HTTP_403_FORBIDDEN)

		subject_id = request.query_params.get('subject_id')
		structured_subject_id = request.query_params.get('structured_subject_id')
		academic_year_id = request.query_params.get('academic_year_id')
		period_id = request.query_params.get('period_id')
		if not (subject_id or structured_subject_id) or not academic_year_id or not period_id:
			return Response(
				{'detail': 'structured_subject_id (or subject_id), academic_year_id and period_id are required.'},
				status=status.HTTP_400_BAD_REQUEST,
			)

		if request.user.role == User.Role.TEACHER:
			class_ids = self._teacher_class_ids(
				request.user,
				subject_id=subject_id,
				structured_subject_id=structured_subject_id,
				academic_year_id=academic_year_id,
			)
		else:
			assignment_filter = dict(academic_year_id=academic_year_id)
			if structured_subject_id:
				assignment_filter['structured_subject_id'] = structured_subject_id
			else:
				assignment_filter['subject_id'] = subject_id
			class_ids = TeachingAssignment.objects.filter(**assignment_filter).values_list('school_class_id', flat=True).distinct()

		classes = SchoolClass.objects.select_related('school', 'level', 'cycle_level', 'specialty').filter(id__in=class_ids).order_by('name')
		cards = []
		for school_class in classes:
			total_students = Student.objects.filter(
				current_class=school_class,
				academic_year_id=academic_year_id,
			).count()

			grade_filter = dict(
				student__current_class=school_class,
				student__academic_year_id=academic_year_id,
				academic_year_id=academic_year_id,
				period_id=period_id,
			)
			if structured_subject_id:
				grade_filter['structured_subject_id'] = structured_subject_id
			else:
				grade_filter['subject_id'] = subject_id
			graded_students = Grade.objects.filter(**grade_filter).values_list('student_id', flat=True).distinct().count()

			is_university = school_class.school.school_type == 'university'
			if is_university and school_class.specialty:
				context_label = school_class.specialty.name
			elif school_class.cycle_level:
				context_label = school_class.cycle_level.name
			elif school_class.level:
				context_label = school_class.level.name
			else:
				context_label = school_class.name

			cards.append(
				{
					'class_id': school_class.id,
					'class_name': school_class.name,
					'school_type': school_class.school.school_type,
					'context_label': context_label,
					'graded_students': graded_students,
					'total_students': total_students,
					'progress': f'{graded_students}/{total_students}',
				}
			)

		return Response(
			{
				'structured_subject_id': int(structured_subject_id) if structured_subject_id else None,
				'subject_id': int(subject_id) if subject_id else None,
				'academic_year_id': int(academic_year_id),
				'period_id': int(period_id),
				'cards': cards,
			},
			status=status.HTTP_200_OK,
		)

	@action(detail=False, methods=['get'], url_path='student/(?P<student_id>[^/.]+)')
	def list_student_grades(self, request, student_id=None):
		queryset = self.get_queryset().filter(student_id=student_id)
		period_id = request.query_params.get('period_id')
		if period_id:
			queryset = queryset.filter(period_id=period_id)
		serializer = self.get_serializer(queryset, many=True)
		return Response(serializer.data, status=status.HTTP_200_OK)

	@action(detail=False, methods=['get'], url_path='student/(?P<student_id>[^/.]+)/average')
	def student_average(self, request, student_id=None):
		"""
		Calcule dynamiquement la moyenne générale d'un étudiant.
		Moyenne par matière = moyenne(tests) + exam (non stockée en DB).
		Moyenne générale = Σ(moy_matière × coef) / Σ(coef).
		"""
		from academics.models import Student
		from operations.models import SubjectCoefficient

		# Récupérer l'étudiant et vérifier accès
		try:
			student = Student.objects.select_related('current_class__level').get(pk=student_id)
		except Student.DoesNotExist:
			return Response({'detail': 'Student not found.'}, status=status.HTTP_404_NOT_FOUND)

		if request.user.role not in {User.Role.SUPERADMIN} and student.school_id != request.user.school_id:
			if request.user.role == User.Role.PARENT and not student.parent.user == request.user:
				return Response({'detail': 'Access denied.'}, status=status.HTTP_403_FORBIDDEN)

		grades = self.get_queryset().filter(student=student)
		level = student.current_class.level

		# Regrouper les notes par matière
		period_id = request.query_params.get('period_id')
		if period_id:
			grades = grades.filter(period_id=period_id)

		subject_grades = {}
		for g in grades:
			group_key = (g.subject_id, g.period_id)
			if group_key not in subject_grades:
				subject_grades[group_key] = {'tests': [], 'exam': None, 'subject': g.subject, 'period': g.period}
			if g.type == Grade.GradeType.TEST:
				subject_grades[group_key]['tests'].append(g.value)
			elif g.type == Grade.GradeType.EXAM:
				subject_grades[group_key]['exam'] = g.value

		coefficients = {
			c.subject_id: c.coefficient
			for c in SubjectCoefficient.objects.filter(level=level, academic_year=student.academic_year)
		}

		details = []
		total_weighted = Decimal('0')
		total_coef = Decimal('0')

		for group_key, data in subject_grades.items():
			sid, pid = group_key
			tests = data['tests']
			exam = data['exam']

			# Formule correcte: (somme_tests + note_exam) / (nb_tests + 1)
			if tests and exam is not None:
				subject_avg = (sum(tests) + exam) / (len(tests) + 1)
			elif tests:
				subject_avg = sum(tests) / len(tests)
			elif exam is not None:
				subject_avg = exam
			else:
				continue  # Pas assez de notes, ignorer la matière

			# Coefficient obligatoire: lever une erreur si absent
			if sid not in coefficients:
				return Response(
					{'detail': f'Coefficient manquant pour la matière id={sid} au niveau "{level.name}". Définir le coefficient avant de calculer la moyenne.'},
					status=status.HTTP_400_BAD_REQUEST,
				)
			coef = coefficients[sid]
			total_weighted += subject_avg * coef
			total_coef += coef
			tests_avg_display = round(float(sum(tests) / len(tests)), 2) if tests else None
			details.append({
				'subject_id': sid,
				'subject_name': data['subject'].name,
				'period_id': pid,
				'period_name': data['period'].name if data['period'] else None,
				'test_average': tests_avg_display,
				'exam': round(float(exam), 2) if exam is not None else None,
				'subject_average': round(float(subject_avg), 2),
				'coefficient': float(coef),
			})

		general_average = round(float(total_weighted / total_coef), 2) if total_coef else None

		return Response({
			'student_id': student.id,
			'student_name': student.full_name,
			'level': level.name,
			'general_average': general_average,
			'details': details,
		}, status=status.HTTP_200_OK)


# ─── SubjectCoefficient ──────────────────────────────────────────────────────

class SubjectCoefficientViewSet(viewsets.ModelViewSet):
	serializer_class = SubjectCoefficientSerializer
	permission_classes = [IsAuthenticated]

	def get_queryset(self):
		return SubjectCoefficient.objects.select_related('subject', 'level').all().order_by('level__order', 'subject__name')

	def perform_create(self, serializer):
		if self.request.user.role not in {User.Role.SUPERADMIN}:
			raise PermissionDenied('Only superadmin can manage subject coefficients.')
		serializer.save()

	def perform_update(self, serializer):
		if self.request.user.role not in {User.Role.SUPERADMIN}:
			raise PermissionDenied('Only superadmin can manage subject coefficients.')
		serializer.save()

	def perform_destroy(self, instance):
		if self.request.user.role not in {User.Role.SUPERADMIN}:
			raise PermissionDenied('Only superadmin can manage subject coefficients.')
		instance.delete()


class AbsenceViewSet(viewsets.ModelViewSet):
	serializer_class = AbsenceSerializer
	permission_classes = [IsAuthenticated]

	def get_queryset(self):
		user = self.request.user
		qs = Absence.objects.select_related(
			'student', 'student__current_class', 'recorded_by', 'structured_subject'
		).all().order_by('-date', '-created_at')

		if user.role == User.Role.SUPERADMIN:
			pass
		elif user.role == User.Role.PARENT:
			qs = qs.filter(student__parent__user=user)
		elif user.school_id is None:
			return Absence.objects.none()
		else:
			qs = qs.filter(student__school_id=user.school_id)

		params = self.request.query_params
		date = params.get('date')
		date_from = params.get('date_from')
		date_to = params.get('date_to')
		student_id = params.get('student_id')
		class_id = params.get('class_id')
		cycle_id = params.get('cycle_id')
		cycle_level_id = params.get('cycle_level_id')
		structured_subject_id = params.get('structured_subject_id')
		is_justified = params.get('is_justified')
		search = params.get('search', '').strip()

		if date:
			qs = qs.filter(date=date)
		if date_from:
			qs = qs.filter(date__gte=date_from)
		if date_to:
			qs = qs.filter(date__lte=date_to)
		if student_id:
			qs = qs.filter(student_id=student_id)
		if class_id:
			qs = qs.filter(student__current_class_id=class_id)
		if cycle_id:
			qs = qs.filter(student__current_class__cycle_id=cycle_id)
		if cycle_level_id:
			qs = qs.filter(student__current_class__cycle_level_id=cycle_level_id)
		if structured_subject_id:
			qs = qs.filter(structured_subject_id=structured_subject_id)
		if is_justified is not None:
			qs = qs.filter(is_justified=is_justified.lower() in {'true', '1', 'yes'})
		if search:
			qs = qs.filter(
				Q(student__full_name__icontains=search) |
				Q(student__call_number__icontains=search) |
				Q(student__registration_number__icontains=search)
			)

		return qs

	def list(self, request, *args, **kwargs):
		queryset = self.get_queryset()
		page_number = int(request.query_params.get('page', 1) or 1)
		page_size = int(request.query_params.get('page_size', 20) or 20)
		page_size = min(max(page_size, 1), 100)
		from django.core.paginator import Paginator, EmptyPage
		paginator = Paginator(queryset, page_size)
		try:
			page = paginator.page(page_number)
		except EmptyPage:
			page = []
		serializer = self.get_serializer(page, many=True)
		return Response({
			'count': paginator.count,
			'page': page_number,
			'page_size': page_size,
			'results': serializer.data,
		})

	def create(self, request, *args, **kwargs):
		if request.user.role not in {User.Role.SUPERVISOR, User.Role.SUPERADMIN}:
			return Response({'detail': 'Only supervisor or superadmin can add absence.'}, status=status.HTTP_403_FORBIDDEN)
		response = super().create(request, *args, **kwargs)
		if response.status_code == 201:
			from notifications.models import EventNotification
			absence_id = response.data.get('id')
			if absence_id:
				try:
					absence = Absence.objects.select_related(
						'student__parent__user', 'student__current_class'
					).get(pk=absence_id)
					student = absence.student
					# Notification parent
					if hasattr(student, 'parent') and hasattr(student.parent, 'user'):
						subject_name = absence.structured_subject.name if absence.structured_subject else ''
						msg = f'Votre enfant {student.full_name} a été absent(e) le {absence.date}'
						if subject_name:
							msg += f' en {subject_name}'
						msg += '.'
						EventNotification.objects.create(
							recipient=student.parent.user,
							student=student,
							category=EventNotification.Category.ABSENCE,
							title='Absence enregistrée',
							message=msg,
							metadata={'absence_id': absence_id},
						)
					# Journal d'activité
					ActivityLog.objects.create(
						user=request.user,
						school_id=getattr(request.user, 'school_id', None),
						action=ActivityLog.Action.CREATE,
						target_type='absence',
						target_id=absence_id,
						target_name=student.full_name,
						detail=f'a enregistré une absence pour {student.full_name} le {absence.date}',
						school_class_id=student.current_class_id,
						metadata={
							'student_id': student.id,
							'student_name': student.full_name,
							'date': str(absence.date),
							'is_justified': absence.is_justified,
						},
						ip_address=_get_client_ip(request),
					)
				except Exception:
					pass
		return response


class SupervisorDashboardViewSet(viewsets.ViewSet):
	permission_classes = [IsAuthenticated]

	@action(detail=False, methods=['get'], url_path='stats')
	def stats(self, request):
		user = request.user
		if user.role not in {User.Role.SUPERVISOR, User.Role.SUPERADMIN}:
			return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

		from django.utils import timezone
		from notifications.models import Announcement, EventNotification

		today = timezone.localdate()

		if user.role == User.Role.SUPERVISOR:
			school_id = user.school_id
			if not school_id:
				return Response({'detail': 'Supervisor not linked to a school.'}, status=status.HTTP_400_BAD_REQUEST)
			absences_today = Absence.objects.filter(
				student__school_id=school_id,
				date=today,
			).count()
			announcements_sent = Announcement.objects.filter(
				created_by=user,
			).count()
		else:
			school_id = request.query_params.get('school_id')
			absences_today = Absence.objects.filter(date=today)
			if school_id:
				absences_today = absences_today.filter(student__school_id=school_id)
			absences_today = absences_today.count()
			announcements_sent = Announcement.objects.filter(created_by=user).count()

		unread_notifications = EventNotification.objects.filter(
			recipient=user, is_read=False
		).count()

		return Response({
			'absences_today': absences_today,
			'announcements_sent': announcements_sent,
			'unread_notifications': unread_notifications,
		}, status=status.HTTP_200_OK)


class IncidentViewSet(viewsets.ModelViewSet):
	serializer_class = IncidentSerializer
	permission_classes = [IsAuthenticated]

	def get_queryset(self):
		user = self.request.user
		qs = Incident.objects.select_related(
			'student', 'student__current_class', 'recorded_by'
		).all().order_by('-date', '-created_at')

		if user.role == User.Role.SUPERADMIN:
			pass
		elif user.role == User.Role.PARENT:
			qs = qs.filter(student__parent__user=user)
		elif user.school_id is None:
			return Incident.objects.none()
		else:
			qs = qs.filter(student__school_id=user.school_id)

		params = self.request.query_params
		student_id = params.get('student_id') or params.get('student')
		severity = params.get('severity')
		date = params.get('date')
		class_id = params.get('class_id')

		if student_id:
			qs = qs.filter(student_id=student_id)
		if severity:
			qs = qs.filter(severity=severity)
		if date:
			qs = qs.filter(date=date)
		if class_id:
			qs = qs.filter(student__current_class_id=class_id)

		return qs

	def list(self, request, *args, **kwargs):
		queryset = self.get_queryset()
		page_number = int(request.query_params.get('page', 1) or 1)
		page_size = int(request.query_params.get('page_size', 20) or 20)
		page_size = min(max(page_size, 1), 100)
		from django.core.paginator import Paginator, EmptyPage
		paginator = Paginator(queryset, page_size)
		try:
			page = paginator.page(page_number)
		except EmptyPage:
			page = []
		serializer = self.get_serializer(page, many=True)
		return Response({
			'count': paginator.count,
			'page': page_number,
			'page_size': page_size,
			'results': serializer.data,
		})

	def create(self, request, *args, **kwargs):
		if request.user.role not in {User.Role.SUPERVISOR, User.Role.SUPERADMIN}:
			return Response({'detail': 'Only supervisor or superadmin can add incident.'}, status=status.HTTP_403_FORBIDDEN)
		response = super().create(request, *args, **kwargs)
		if response.status_code == 201:
			from notifications.models import EventNotification
			incident_id = response.data.get('id')
			if incident_id:
				try:
					incident = Incident.objects.select_related('student__parent__user').get(pk=incident_id)
					student = incident.student
					if hasattr(student, 'parent') and hasattr(student.parent, 'user'):
						EventNotification.objects.create(
							recipient=student.parent.user,
							student=student,
							category=EventNotification.Category.INCIDENT,
							title='Incident signalé',
							message=f'Un incident a été signalé pour {student.full_name} : {incident.title}.',
							metadata={'incident_id': incident_id, 'severity': incident.severity},
						)
				except Exception:
					pass


# ─── Statistiques directeur ──────────────────────────────────────────────────

class DirectorStatisticsViewSet(viewsets.ViewSet):
	permission_classes = [IsAuthenticated]

	def _get_school(self, user):
		if user.role == User.Role.SUPERADMIN:
			return None  # superadmin peut voir toutes les écoles
		if user.role not in {User.Role.DIRECTOR, User.Role.SECRETARY}:
			return False
		if not user.school_id:
			return False
		try:
			return School.objects.get(pk=user.school_id)
		except School.DoesNotExist:
			return False

	def _build_stats(self, school, academic_year_id=None):
		is_university = school.school_type == School.SchoolType.UNIVERSITY

		if is_university:
			return self._build_university_stats(school, academic_year_id)
		return self._build_school_stats(school, academic_year_id)

	# ── École ──────────────────────────────────────────────────────────────────

	def _build_school_stats(self, school, academic_year_id=None):
		from django.db.models import Avg, Count, Q

		rc_qs = ReportCard.objects.filter(
			school_class__school=school,
			is_complete=True,
		).select_related('school_class__level', 'period', 'student')

		if academic_year_id:
			rc_qs = rc_qs.filter(academic_year_id=academic_year_id)

		# 1 — Taux de réussite par classe
		by_class = {}
		for rc in rc_qs:
			cl = rc.school_class
			level = cl.level
			key = (cl.id, cl.name, rc.period.name)
			if key not in by_class:
				by_class[key] = {
					'total': 0, 'passed': 0,
					'cycle': level.get_school_cycle_display() if level else '',
					'level': level.name if level else '',
				}
			by_class[key]['total'] += 1
			if rc.general_average >= 10:
				by_class[key]['passed'] += 1

		success_by_class = [
			{
				'class_id': k[0],
				'class_name': k[1],
				'cycle': v['cycle'],
				'level': v['level'],
				'period': k[2],
				'total_students': v['total'],
				'passed': v['passed'],
				'failed': v['total'] - v['passed'],
				'success_rate': round(v['passed'] / v['total'] * 100, 1) if v['total'] else 0,
			}
			for k, v in sorted(by_class.items(), key=lambda x: x[0][1])
		]

		# 2 — Taux de réussite par matière
		rcl_qs = ReportCardLine.objects.filter(
			report_card__school_class__school=school,
			report_card__is_complete=True,
		).select_related('subject', 'report_card__period')
		if academic_year_id:
			rcl_qs = rcl_qs.filter(report_card__academic_year_id=academic_year_id)

		by_subject = {}
		for line in rcl_qs:
			key = (line.subject_id, line.subject.name, line.report_card.period.name)
			if key not in by_subject:
				by_subject[key] = {'total': 0, 'passed': 0}
			by_subject[key]['total'] += 1
			if line.subject_average >= 10:
				by_subject[key]['passed'] += 1

		success_by_subject = [
			{
				'subject_id': k[0],
				'subject_name': k[1],
				'period': k[2],
				'total_students': v['total'],
				'passed': v['passed'],
				'failed': v['total'] - v['passed'],
				'success_rate': round(v['passed'] / v['total'] * 100, 1) if v['total'] else 0,
			}
			for k, v in sorted(by_subject.items(), key=lambda x: x[0][1])
		]

		# 3 — Taux de réussite par enseignant
		teacher_qs = TeachingAssignment.objects.filter(
			school_class__school=school,
		).select_related('teacher__user', 'subject', 'school_class')
		if academic_year_id:
			teacher_qs = teacher_qs.filter(academic_year_id=academic_year_id)

		by_teacher = {}
		for assignment in teacher_qs:
			t_id = assignment.teacher_id
			t_name = assignment.teacher.user.full_name
			s_name = assignment.subject.name if assignment.subject else '—'
			key = (t_id, t_name, s_name)
			if key not in by_teacher:
				by_teacher[key] = {'total': 0, 'passed': 0}
			lines = ReportCardLine.objects.filter(
				report_card__school_class=assignment.school_class,
				report_card__is_complete=True,
				subject=assignment.subject,
			)
			if academic_year_id:
				lines = lines.filter(report_card__academic_year_id=academic_year_id)
			for line in lines:
				by_teacher[key]['total'] += 1
				if line.subject_average >= 10:
					by_teacher[key]['passed'] += 1

		success_by_teacher = [
			{
				'teacher_name': k[1],
				'subject': k[2],
				'total_students': v['total'],
				'passed': v['passed'],
				'failed': v['total'] - v['passed'],
				'success_rate': round(v['passed'] / v['total'] * 100, 1) if v['total'] else 0,
			}
			for k, v in sorted(by_teacher.items(), key=lambda x: x[0][1])
		]

		# 4 — Évolution des moyennes par période (trimestre)
		from django.db.models import Avg
		evolution_qs = rc_qs.values('period__name', 'period__order').annotate(
			avg=Avg('general_average'),
			total=Count('id'),
			passed=Count('id', filter=Q(general_average__gte=10)),
		).order_by('period__order')

		average_evolution = [
			{
				'period': e['period__name'],
				'average': round(float(e['avg']), 2) if e['avg'] else None,
				'total_students': e['total'],
				'passed': e['passed'],
				'success_rate': round(e['passed'] / e['total'] * 100, 1) if e['total'] else 0,
			}
			for e in evolution_qs
		]

		# 5 — Comparaison entre classes (par période)
		by_comp = {}
		for rc in rc_qs:
			cl = rc.school_class
			level = cl.level
			key = (cl.id, cl.name, rc.period.name, getattr(rc.period, 'order', 0))
			if key not in by_comp:
				by_comp[key] = {
					'avg_sum': 0, 'count': 0, 'passed': 0, 'total': 0,
					'cycle': level.get_school_cycle_display() if level else '',
					'level': level.name if level else '',
				}
			by_comp[key]['total'] += 1
			if rc.general_average is not None:
				by_comp[key]['avg_sum'] += float(rc.general_average)
				by_comp[key]['count'] += 1
			if rc.general_average and rc.general_average >= 10:
				by_comp[key]['passed'] += 1

		class_comparison = [
			{
				'class_name': k[1],
				'cycle': v['cycle'],
				'level': v['level'],
				'period': k[2],
				'average': round(v['avg_sum'] / v['count'], 2) if v['count'] else None,
				'total_students': v['total'],
				'passed': v['passed'],
				'success_rate': round(v['passed'] / v['total'] * 100, 1) if v['total'] else 0,
			}
			for k, v in sorted(by_comp.items(), key=lambda x: (x[0][3], x[0][1]))
		]

		return {
			'school_type': 'school',
			'success_by_class': success_by_class,
			'success_by_subject': success_by_subject,
			'success_by_teacher': success_by_teacher,
			'average_evolution': average_evolution,
			'class_comparison': class_comparison,
		}

	# ── Université ─────────────────────────────────────────────────────────────

	def _build_university_stats(self, school, academic_year_id=None):
		from django.db.models import Avg, Count, Q

		rc_qs = UniversityReportCard.objects.filter(
			school_class__school=school,
			is_complete=True,
		).select_related(
			'school_class', 'school_class__department',
			'school_class__specialty', 'school_class__cycle',
			'school_class__cycle_level', 'period',
		)
		if academic_year_id:
			rc_qs = rc_qs.filter(academic_year_id=academic_year_id)

		# 1 — Taux de réussite par classe
		by_class = {}
		for rc in rc_qs:
			cl = rc.school_class
			key = (cl.id, cl.name, rc.period.name)
			if key not in by_class:
				by_class[key] = {
					'total': 0, 'passed': 0,
					'department': cl.department.name if cl.department else '',
					'specialty': cl.specialty.name if cl.specialty else '',
					'cycle': cl.cycle.name if cl.cycle else '',
					'level': cl.cycle_level.name if cl.cycle_level else '',
				}
			by_class[key]['total'] += 1
			if rc.general_average and rc.general_average >= 10:
				by_class[key]['passed'] += 1

		success_by_class = [
			{
				'class_id': k[0],
				'class_name': k[1],
				'department': v['department'],
				'specialty': v['specialty'],
				'cycle': v['cycle'],
				'level': v['level'],
				'period': k[2],
				'total_students': v['total'],
				'passed': v['passed'],
				'failed': v['total'] - v['passed'],
				'success_rate': round(v['passed'] / v['total'] * 100, 1) if v['total'] else 0,
			}
			for k, v in sorted(by_class.items(), key=lambda x: x[0][1])
		]

		# 2 — Taux de réussite par matière
		rcl_qs = UniversityReportCardLine.objects.filter(
			module__report_card__school_class__school=school,
			module__report_card__is_complete=True,
		).select_related('structured_subject', 'module__report_card__period')
		if academic_year_id:
			rcl_qs = rcl_qs.filter(module__report_card__academic_year_id=academic_year_id)

		by_subject = {}
		for line in rcl_qs:
			name = line.subject_name
			period = line.module.report_card.period.name
			key = (name, period)
			if key not in by_subject:
				by_subject[key] = {'total': 0, 'passed': 0}
			by_subject[key]['total'] += 1
			if line.subject_average and line.subject_average >= 10:
				by_subject[key]['passed'] += 1

		success_by_subject = [
			{
				'subject_name': k[0],
				'period': k[1],
				'total_students': v['total'],
				'passed': v['passed'],
				'failed': v['total'] - v['passed'],
				'success_rate': round(v['passed'] / v['total'] * 100, 1) if v['total'] else 0,
			}
			for k, v in sorted(by_subject.items(), key=lambda x: x[0][0])
		]

		# 3 — Taux de réussite par enseignant
		teacher_qs = TeachingAssignment.objects.filter(
			school_class__school=school,
		).select_related('teacher__user', 'structured_subject', 'school_class')
		if academic_year_id:
			teacher_qs = teacher_qs.filter(academic_year_id=academic_year_id)

		by_teacher = {}
		for assignment in teacher_qs:
			if not assignment.structured_subject:
				continue
			t_name = assignment.teacher.user.full_name
			s_name = assignment.structured_subject.name
			key = (assignment.teacher_id, t_name, s_name)
			if key not in by_teacher:
				by_teacher[key] = {'total': 0, 'passed': 0}
			lines = UniversityReportCardLine.objects.filter(
				module__report_card__school_class=assignment.school_class,
				module__report_card__is_complete=True,
				structured_subject=assignment.structured_subject,
			)
			if academic_year_id:
				lines = lines.filter(module__report_card__academic_year_id=academic_year_id)
			for line in lines:
				by_teacher[key]['total'] += 1
				if line.subject_average and line.subject_average >= 10:
					by_teacher[key]['passed'] += 1

		success_by_teacher = [
			{
				'teacher_name': k[1],
				'subject': k[2],
				'total_students': v['total'],
				'passed': v['passed'],
				'failed': v['total'] - v['passed'],
				'success_rate': round(v['passed'] / v['total'] * 100, 1) if v['total'] else 0,
			}
			for k, v in sorted(by_teacher.items(), key=lambda x: x[0][1])
		]

		# 4 — Évolution par semestre
		evolution_qs = rc_qs.values('period__name', 'period__order').annotate(
			avg=Avg('general_average'),
			total=Count('id'),
			passed=Count('id', filter=Q(general_average__gte=10)),
		).order_by('period__order')

		average_evolution = [
			{
				'period': e['period__name'],
				'average': round(float(e['avg']), 2) if e['avg'] else None,
				'total_students': e['total'],
				'passed': e['passed'],
				'success_rate': round(e['passed'] / e['total'] * 100, 1) if e['total'] else 0,
			}
			for e in evolution_qs
		]

		# 5 — Comparaison entre classes
		by_comp = {}
		for rc in rc_qs:
			cl = rc.school_class
			key = (cl.id, cl.name, rc.period.name, getattr(rc.period, 'order', 0))
			if key not in by_comp:
				by_comp[key] = {
					'avg_sum': 0, 'count': 0, 'passed': 0, 'total': 0,
					'department': cl.department.name if cl.department else '',
					'specialty': cl.specialty.name if cl.specialty else '',
					'cycle': cl.cycle.name if cl.cycle else '',
					'level': cl.cycle_level.name if cl.cycle_level else '',
				}
			by_comp[key]['total'] += 1
			if rc.general_average is not None:
				by_comp[key]['avg_sum'] += float(rc.general_average)
				by_comp[key]['count'] += 1
			if rc.general_average and rc.general_average >= 10:
				by_comp[key]['passed'] += 1

		class_comparison = [
			{
				'class_name': k[1],
				'department': v['department'],
				'specialty': v['specialty'],
				'cycle': v['cycle'],
				'level': v['level'],
				'period': k[2],
				'average': round(v['avg_sum'] / v['count'], 2) if v['count'] else None,
				'total_students': v['total'],
				'passed': v['passed'],
				'success_rate': round(v['passed'] / v['total'] * 100, 1) if v['total'] else 0,
			}
			for k, v in sorted(by_comp.items(), key=lambda x: (x[0][3], x[0][1]))
		]

		return {
			'school_type': 'university',
			'success_by_class': success_by_class,
			'success_by_subject': success_by_subject,
			'success_by_teacher': success_by_teacher,
			'average_evolution': average_evolution,
			'class_comparison': class_comparison,
		}

	# ── Actions ────────────────────────────────────────────────────────────────

	@action(detail=False, methods=['get'], url_path='stats')
	def stats(self, request):
		school = self._get_school(request.user)
		if school is False:
			return Response({'detail': 'Permission insuffisante.'}, status=status.HTTP_403_FORBIDDEN)
		if school is None:
			school_id = request.query_params.get('school_id')
			if not school_id:
				return Response({'detail': 'school_id requis pour superadmin.'}, status=status.HTTP_400_BAD_REQUEST)
			try:
				school = School.objects.get(pk=school_id)
			except School.DoesNotExist:
				return Response({'detail': 'École introuvable.'}, status=status.HTTP_404_NOT_FOUND)

		academic_year_id = request.query_params.get('academic_year_id')
		data = self._build_stats(school, academic_year_id)
		return Response(data)

	@action(detail=False, methods=['get'], url_path='export-excel')
	def export_excel(self, request):
		from openpyxl import Workbook
		from openpyxl.styles import Font, PatternFill, Alignment
		from django.http import HttpResponse

		school = self._get_school(request.user)
		if school is False:
			return Response({'detail': 'Permission insuffisante.'}, status=status.HTTP_403_FORBIDDEN)
		if school is None:
			school_id = request.query_params.get('school_id')
			if not school_id:
				return Response({'detail': 'school_id requis pour superadmin.'}, status=status.HTTP_400_BAD_REQUEST)
			try:
				school = School.objects.get(pk=school_id)
			except School.DoesNotExist:
				return Response({'detail': 'École introuvable.'}, status=status.HTTP_404_NOT_FOUND)

		academic_year_id = request.query_params.get('academic_year_id')
		data = self._build_stats(school, academic_year_id)

		wb = Workbook()
		header_font = Font(bold=True, color='FFFFFF')
		header_fill = PatternFill(fill_type='solid', fgColor='2C3E50')
		center = Alignment(horizontal='center')

		def make_sheet(wb, title, headers, rows, first=False):
			ws = wb.active if first else wb.create_sheet(title=title)
			if first:
				ws.title = title
			ws.append(headers)
			for cell in ws[1]:
				cell.font = header_font
				cell.fill = header_fill
				cell.alignment = center
			for row in rows:
				ws.append(row)
			for col in ws.columns:
				max_len = max(len(str(cell.value or '')) for cell in col)
				ws.column_dimensions[col[0].column_letter].width = max(max_len + 4, 12)
			return ws

		# Feuille 1 — Taux de réussite par classe
		is_univ = data['school_type'] == 'university'
		if is_univ:
			class_headers = ['Classe', 'Département', 'Spécialité', 'Cycle', 'Niveau', 'Période', 'Total élèves', 'Reçus', 'Échoués', 'Taux de réussite (%)']
			class_rows = [[r['class_name'], r['department'], r['specialty'], r['cycle'], r['level'], r['period'], r['total_students'], r['passed'], r['failed'], r['success_rate']] for r in data['success_by_class']]
		else:
			class_headers = ['Classe', 'Cycle', 'Niveau', 'Période', 'Total élèves', 'Reçus', 'Échoués', 'Taux de réussite (%)']
			class_rows = [[r['class_name'], r['cycle'], r['level'], r['period'], r['total_students'], r['passed'], r['failed'], r['success_rate']] for r in data['success_by_class']]
		make_sheet(wb, 'Réussite par classe', class_headers, class_rows, first=True)

		# Feuille 2 — Taux de réussite par matière
		make_sheet(wb, 'Réussite par matière',
			['Matière', 'Période', 'Total élèves', 'Reçus', 'Échoués', 'Taux de réussite (%)'],
			[[r['subject_name'], r['period'], r['total_students'], r['passed'], r['failed'], r['success_rate']]
			 for r in data['success_by_subject']],
		)

		# Feuille 3 — Taux de réussite par enseignant
		make_sheet(wb, 'Réussite par enseignant',
			['Enseignant', 'Matière', 'Total élèves', 'Reçus', 'Échoués', 'Taux de réussite (%)'],
			[[r['teacher_name'], r['subject'], r['total_students'], r['passed'], r['failed'], r['success_rate']]
			 for r in data['success_by_teacher']],
		)

		# Feuille 4 — Évolution des moyennes
		make_sheet(wb, 'Évolution moyennes',
			['Période', 'Moyenne générale', 'Total élèves', 'Reçus', 'Taux de réussite (%)'],
			[[r['period'], r['average'], r['total_students'], r['passed'], r['success_rate']]
			 for r in data['average_evolution']],
		)

		# Feuille 5 — Comparaison entre classes
		if is_univ:
			comp_headers = ['Classe', 'Département', 'Spécialité', 'Cycle', 'Niveau', 'Période', 'Moyenne', 'Total élèves', 'Reçus', 'Taux de réussite (%)']
			comp_rows = [[r['class_name'], r['department'], r['specialty'], r['cycle'], r['level'], r['period'], r['average'], r['total_students'], r['passed'], r['success_rate']] for r in data['class_comparison']]
		else:
			comp_headers = ['Classe', 'Cycle', 'Niveau', 'Période', 'Moyenne', 'Total élèves', 'Reçus', 'Taux de réussite (%)']
			comp_rows = [[r['class_name'], r['cycle'], r['level'], r['period'], r['average'], r['total_students'], r['passed'], r['success_rate']] for r in data['class_comparison']]
		make_sheet(wb, 'Comparaison classes', comp_headers, comp_rows)

		response = HttpResponse(
			content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
		)
		response['Content-Disposition'] = f'attachment; filename="statistiques_{school.code}.xlsx"'
		wb.save(response)
		return response
		return response
