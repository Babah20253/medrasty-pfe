from django.db import migrations, models


STATUS_CHOICES = [
    ('valid', 'Valide'),
    ('rattrapage', 'Rattrapage'),
    ('ajournee', 'Ajournee'),
]


class Migration(migrations.Migration):

    dependencies = [
        ('operations', '0007_report_card_statuses'),
    ]

    operations = [
        migrations.AlterField(
            model_name='reportcard',
            name='status',
            field=models.CharField(choices=STATUS_CHOICES, default='valid', max_length=20),
        ),
        migrations.AlterField(
            model_name='reportcardline',
            name='status',
            field=models.CharField(choices=STATUS_CHOICES, default='valid', max_length=20),
        ),
        migrations.AlterField(
            model_name='universityreportcard',
            name='status',
            field=models.CharField(choices=STATUS_CHOICES, default='valid', max_length=20),
        ),
        migrations.AlterField(
            model_name='universityreportcardline',
            name='status',
            field=models.CharField(choices=STATUS_CHOICES, default='valid', max_length=20),
        ),
        migrations.AlterField(
            model_name='universityreportcardmodule',
            name='status',
            field=models.CharField(choices=STATUS_CHOICES, default='valid', max_length=20),
        ),
    ]
