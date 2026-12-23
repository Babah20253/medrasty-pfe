from django.db import migrations, models
from django.db.models import Q


class Migration(migrations.Migration):

    dependencies = [
        ('academics', '0009_student_student_type'),
    ]

    operations = [
        migrations.AddField(
            model_name='student',
            name='call_number',
            field=models.PositiveIntegerField(blank=True, null=True),
        ),
        migrations.AlterField(
            model_name='student',
            name='registration_number',
            field=models.CharField(blank=True, default='', max_length=100),
        ),
        migrations.RemoveConstraint(
            model_name='student',
            name='unique_registration_per_school',
        ),
        migrations.AddConstraint(
            model_name='student',
            constraint=models.UniqueConstraint(
                condition=~Q(registration_number=''),
                fields=('school', 'registration_number'),
                name='unique_registration_per_school',
            ),
        ),
        migrations.AddConstraint(
            model_name='student',
            constraint=models.UniqueConstraint(
                condition=Q(call_number__isnull=False),
                fields=('current_class', 'academic_year', 'call_number'),
                name='unique_call_number_per_class_year',
            ),
        ),
    ]
