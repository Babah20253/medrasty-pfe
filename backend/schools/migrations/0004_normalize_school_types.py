from django.db import migrations, models


def normalize_school_types(apps, schema_editor):
    School = apps.get_model('schools', 'School')
    School.objects.filter(school_type__in=['primary', 'college', 'high_school']).update(school_type='school')


class Migration(migrations.Migration):

    dependencies = [
        ('schools', '0003_school_logo'),
    ]

    operations = [
        migrations.RunPython(normalize_school_types, migrations.RunPython.noop),
        migrations.AlterField(
            model_name='school',
            name='school_type',
            field=models.CharField(
                choices=[('university', 'University'), ('school', 'School')],
                default='school',
                max_length=20,
            ),
        ),
    ]
