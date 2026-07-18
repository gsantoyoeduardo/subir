# Generated manually - Change Vehiculo from Almacen to Sucursal

from django.db import migrations, models
import django.db.models.deletion
import uuid


def migrate_vehiculo_to_sucursal(apps, schema_editor):
    """Migrate existing vehicles from almacen to sucursal."""
    Vehiculo = apps.get_model('picking', 'Vehiculo')
    for vehiculo in Vehiculo.objects.all():
        if vehiculo.idalmacen and vehiculo.idalmacen.idsucursal:
            vehiculo.idsucursal = vehiculo.idalmacen.idsucursal
            vehiculo.save()


class Migration(migrations.Migration):

    dependencies = [
        ('picking', '0004_add_almacen_destino_estrategia'),
        ('empresa', '0001_initial'),
    ]

    operations = [
        # Step 1: Add idsucursal field as nullable
        migrations.AddField(
            model_name='vehiculo',
            name='idsucursal',
            field=models.ForeignKey(
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                to='empresa.sucursal',
                db_column='idsucursal',
            ),
        ),
        # Step 2: Migrate data from idalmacen to idsucursal
        migrations.RunPython(migrate_vehiculo_to_sucursal),
        # Step 3: Make idsucursal non-nullable
        migrations.AlterField(
            model_name='vehiculo',
            name='idsucursal',
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.CASCADE,
                to='empresa.sucursal',
                db_column='idsucursal',
            ),
        ),
        # Step 4: Remove unique_together constraint with idalmacen
        migrations.AlterUniqueTogether(
            name='vehiculo',
            unique_together=set(),
        ),
        # Step 5: Remove idalmacen field
        migrations.RemoveField(
            model_name='vehiculo',
            name='idalmacen',
        ),
        # Step 6: Add new unique_together constraint with idsucursal
        migrations.AlterUniqueTogether(
            name='vehiculo',
            unique_together={('idsucursal', 'codigo')},
        ),
    ]
