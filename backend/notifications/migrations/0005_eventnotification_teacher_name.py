from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('notifications', '0004_teacher_message_subject'),
    ]

    operations = [
        migrations.AddField(
            model_name='eventnotification',
            name='teacher_name',
            field=models.CharField(blank=True, default='', max_length=255),
        ),
    ]
