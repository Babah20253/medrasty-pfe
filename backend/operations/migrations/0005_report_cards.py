import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

	dependencies = [
		('academics', '0009_student_student_type'),
		('operations', '0004_grade_period_and_constraints'),
	]

	operations = [
		migrations.CreateModel(
			name='ReportCard',
			fields=[
				('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
				('cycle', models.CharField(max_length=100)),
				('level', models.CharField(max_length=100)),
				('class_name', models.CharField(max_length=100)),
				('general_average', models.DecimalField(decimal_places=2, max_digits=5)),
				('is_complete', models.BooleanField(default=False)),
				('generated_at', models.DateTimeField(auto_now=True)),
				('academic_year', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='report_cards', to='academics.academicyear')),
				('period', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='report_cards', to='academics.levelperiod')),
				('school_class', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='report_cards', to='academics.schoolclass')),
				('student', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='report_cards', to='academics.student')),
			],
			options={
				'db_table': 'report_cards',
			},
		),
		migrations.CreateModel(
			name='ReportCardLine',
			fields=[
				('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
				('coefficient', models.DecimalField(decimal_places=2, max_digits=5)),
				('test_1', models.DecimalField(blank=True, decimal_places=2, max_digits=5, null=True)),
				('test_2', models.DecimalField(blank=True, decimal_places=2, max_digits=5, null=True)),
				('test_3', models.DecimalField(blank=True, decimal_places=2, max_digits=5, null=True)),
				('exam', models.DecimalField(blank=True, decimal_places=2, max_digits=5, null=True)),
				('test_average', models.DecimalField(blank=True, decimal_places=2, max_digits=5, null=True)),
				('subject_average', models.DecimalField(decimal_places=2, max_digits=5)),
				('report_card', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='lines', to='operations.reportcard')),
				('subject', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='report_card_lines', to='academics.subject')),
			],
			options={
				'db_table': 'report_card_lines',
			},
		),
		migrations.AddConstraint(
			model_name='reportcard',
			constraint=models.UniqueConstraint(fields=('student', 'academic_year', 'period'), name='unique_report_card_per_student_year_period'),
		),
		migrations.AddConstraint(
			model_name='reportcardline',
			constraint=models.UniqueConstraint(fields=('report_card', 'subject'), name='unique_report_card_line_per_subject'),
		),
	]
