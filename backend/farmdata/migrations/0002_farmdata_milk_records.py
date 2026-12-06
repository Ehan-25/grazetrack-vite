from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ('farmdata', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='farmdata',
            name='milk_records',
            field=models.JSONField(default=list),
        ),
    ]
