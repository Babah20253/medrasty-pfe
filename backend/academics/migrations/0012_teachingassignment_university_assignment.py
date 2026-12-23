from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('academics', '0011_studycycle_institution_type_studycycle_order'),
    ]

    operations = [
        migrations.RemoveConstraint(
            model_name='teachingassignment',
            name='unique_teaching_assignment',
        ),
        migrations.AlterField(
            model_name='teachingassignment',
            name='subject',
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name='teaching_assignments',
                to='academics.subject',
            ),
        ),
        migrations.AddField(
            model_name='teachingassignment',
            name='structured_subject',
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name='teaching_assignments',
                to='academics.structuredsubject',
            ),
        ),
        migrations.AddConstraint(
            model_name='teachingassignment',
            constraint=models.UniqueConstraint(
                condition=models.Q(structured_subject__isnull=True),
                fields=['teacher', 'school_class', 'subject', 'academic_year'],
                name='unique_school_teaching_assignment',
            ),
        ),
        migrations.AddConstraint(
            model_name='teachingassignment',
            constraint=models.UniqueConstraint(
                condition=models.Q(subject__isnull=True),
                fields=['teacher', 'school_class', 'structured_subject', 'academic_year'],
                name='unique_university_teaching_assignment',
            ),
        ),
    ]
