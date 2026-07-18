from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('seguridad', '0005_remove_usuario_idempresa_usuario_idsucursal'),
    ]

    operations = [
        migrations.AddField(
            model_name='permiso',
            name='idpadre',
            field=models.ForeignKey(
                blank=True,
                db_column='idpadre',
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name='hijos',
                to='seguridad.permiso',
            ),
        ),
    ]
