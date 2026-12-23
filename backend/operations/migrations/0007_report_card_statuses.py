from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('operations', '0006_university_report_cards'),
    ]

    operations = [
        migrations.AddField(
            model_name='reportcard',
            name='status',
            field=models.CharField(
                choices=[('valid', 'Valide'), ('rattrapage', 'Rattrapage')],
                default='valid',
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name='reportcardline',
            name='status',
            field=models.CharField(
                choices=[('valid', 'Valide'), ('rattrapage', 'Rattrapage')],
                default='valid',
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name='universityreportcard',
            name='status',
            field=models.CharField(
                choices=[('valid', 'Valide'), ('rattrapage', 'Rattrapage')],
                default='valid',
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name='universityreportcardline',
            name='status',
            field=models.CharField(
                choices=[('valid', 'Valide'), ('rattrapage', 'Rattrapage')],
                default='valid',
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name='universityreportcardmodule',
            name='status',
            field=models.CharField(
                choices=[('valid', 'Valide'), ('rattrapage', 'Rattrapage')],
                default='valid',
                max_length=20,
            ),
        ),
    ]
