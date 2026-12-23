from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('operations', '0009_absence_structured_subject'),
    ]

    operations = [
        migrations.AddField(
            model_name='reportcard',
            name='rank',
            field=models.PositiveIntegerField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='reportcard',
            name='class_size',
            field=models.PositiveIntegerField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='reportcard',
            name='absences_count',
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.AddField(
            model_name='universityreportcard',
            name='rank',
            field=models.PositiveIntegerField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='universityreportcard',
            name='class_size',
            field=models.PositiveIntegerField(blank=True, null=True),
        ),
    ]
