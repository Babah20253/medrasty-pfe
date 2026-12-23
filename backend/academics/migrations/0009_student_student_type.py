from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('academics', '0008_schoolclass_cycle_schoolclass_cycle_level_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='student',
            name='student_type',
            field=models.CharField(
                choices=[
                    ('eleve_ecole', 'Eleve Ecole'),
                    ('etudiant_universite', 'Etudiant Universite'),
                ],
                default='eleve_ecole',
                max_length=30,
            ),
        ),
    ]
