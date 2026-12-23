from django.db import migrations, models
from django.db.models import Q


class Migration(migrations.Migration):

	dependencies = [
		('operations', '0002_remove_subjectcoefficient_unique_subject_coefficient_per_level_and_more'),
	]

	operations = [
		migrations.AddField(
			model_name='grade',
			name='test_number',
			field=models.PositiveSmallIntegerField(blank=True, null=True),
		),
		migrations.RemoveConstraint(
			model_name='grade',
			name='unique_grade_type_per_student_subject_year',
		),
		migrations.AddConstraint(
			model_name='grade',
			constraint=models.UniqueConstraint(
				fields=('student', 'subject', 'academic_year', 'test_number'),
				condition=Q(type='test'),
				name='unique_test_number_per_student_subject_year',
			),
		),
		migrations.AddConstraint(
			model_name='grade',
			constraint=models.UniqueConstraint(
				fields=('student', 'subject', 'academic_year'),
				condition=Q(type='exam'),
				name='unique_exam_per_student_subject_year',
			),
		),
	]