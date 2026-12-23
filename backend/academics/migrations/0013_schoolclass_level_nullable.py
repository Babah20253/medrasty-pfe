from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('academics', '0012_teachingassignment_university_assignment'),
    ]

    operations = [
        migrations.AlterField(
            model_name='schoolclass',
            name='level',
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name='classes',
                to='academics.level',
            ),
        ),
    ]
