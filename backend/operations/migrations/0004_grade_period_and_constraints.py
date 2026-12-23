import django.db.models.deletion
from django.db import migrations, models
from django.db.models import Q


class Migration(migrations.Migration):

	dependencies = [
		('academics', '0009_student_student_type'),
		('operations', '0003_grade_test_number_and_constraints'),
	]

	operations = [
		migrations.AddField(
			model_name='grade',
			name='period',
			field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.PROTECT, related_name='grades', to='academics.levelperiod'),
		),
		migrations.RemoveConstraint(
			model_name='grade',
			name='unique_test_number_per_student_subject_year',
		),
		migrations.RemoveConstraint(
			model_name='grade',
			name='unique_exam_per_student_subject_year',
		),
		migrations.AddConstraint(
			model_name='grade',
			constraint=models.UniqueConstraint(
				fields=('student', 'subject', 'academic_year', 'period', 'test_number'),
				condition=Q(type='test'),
				name='unique_test_number_per_student_subject_year_period',
			),
		),
		migrations.AddConstraint(
			model_name='grade',
			constraint=models.UniqueConstraint(
				fields=('student', 'subject', 'academic_year', 'period'),
				condition=Q(type='exam'),
				name='unique_exam_per_student_subject_year_period',
			),
		),
	]
