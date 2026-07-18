import uuid
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('picking', '0002_fix_unique_constraints'),
        ('empresa', '0002_alter_almacen_table_alter_empresa_table_and_more'),
        ('seguridad', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='TipoVehiculo',
            fields=[
                ('estado', models.BooleanField(default=True)),
                ('idultimaauditoria', models.UUIDField(blank=True, null=True)),
                ('idtipovehiculo', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('nombre', models.CharField(max_length=100)),
                ('descripcion', models.TextField(blank=True, null=True)),
                ('largo_cm', models.DecimalField(decimal_places=2, max_digits=10)),
                ('ancho_cm', models.DecimalField(decimal_places=2, max_digits=10)),
                ('alto_cm', models.DecimalField(decimal_places=2, max_digits=10)),
                ('capacidad_peso_kg', models.DecimalField(decimal_places=2, max_digits=10)),
                ('capacidad_volumen_m3', models.DecimalField(decimal_places=4, max_digits=10)),
                ('icono', models.CharField(blank=True, max_length=50, null=True)),
            ],
            options={
                'verbose_name': 'Tipo de Vehículo',
                'verbose_name_plural': 'Tipos de Vehículo',
                'db_table': 'tipovehiculo',
            },
        ),
        migrations.CreateModel(
            name='Vehiculo',
            fields=[
                ('estado', models.BooleanField(default=True)),
                ('idultimaauditoria', models.UUIDField(blank=True, null=True)),
                ('idvehiculo', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('codigo', models.CharField(max_length=50)),
                ('estado_vehiculo', models.CharField(choices=[('disponible', 'Disponible'), ('en_uso', 'En Uso'), ('mantenimiento', 'En Mantenimiento')], default='disponible', max_length=20)),
                ('idalmacen', models.ForeignKey(db_column='idalmacen', on_delete=django.db.models.deletion.CASCADE, to='empresa.almacen')),
                ('idtipovehiculo', models.ForeignKey(db_column='idtipovehiculo', on_delete=django.db.models.deletion.CASCADE, to='picking.tipovehiculo')),
            ],
            options={
                'verbose_name': 'Vehículo',
                'verbose_name_plural': 'Vehículos',
                'db_table': 'vehiculo',
                'unique_together': {('idalmacen', 'codigo')},
            },
        ),
        migrations.CreateModel(
            name='JornadaOperario',
            fields=[
                ('estado', models.BooleanField(default=True)),
                ('idultimaauditoria', models.UUIDField(blank=True, null=True)),
                ('idjornada', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('fecha_inicio', models.DateTimeField(auto_now_add=True)),
                ('fecha_fin', models.DateTimeField(blank=True, null=True)),
                ('estado_jornada', models.CharField(choices=[('activa', 'Activa'), ('pausada', 'Pausada'), ('finalizada', 'Finalizada')], default='activa', max_length=20)),
                ('idusuario', models.ForeignKey(db_column='idusuario', on_delete=django.db.models.deletion.CASCADE, to='seguridad.usuario')),
                ('idvehiculo', models.ForeignKey(db_column='idvehiculo', on_delete=django.db.models.deletion.CASCADE, to='picking.vehiculo')),
            ],
            options={
                'verbose_name': 'Jornada de Operario',
                'verbose_name_plural': 'Jornadas de Operario',
                'db_table': 'jornadaoperario',
            },
        ),
        migrations.AddField(
            model_name='ordenpicking',
            name='idvehiculo',
            field=models.ForeignKey(blank=True, db_column='idvehiculo', null=True, on_delete=django.db.models.deletion.SET_NULL, to='picking.vehiculo'),
        ),
        migrations.AddField(
            model_name='ordenpicking',
            name='idjornada',
            field=models.ForeignKey(blank=True, db_column='idjornada', null=True, on_delete=django.db.models.deletion.SET_NULL, to='picking.jornadaoperario'),
        ),
        migrations.AddField(
            model_name='ordenpicking',
            name='fecha_asignacion',
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AlterField(
            model_name='ordenpicking',
            name='estado',
            field=models.CharField(choices=[('pendiente', 'Pendiente'), ('asignado', 'Asignado'), ('en_proceso', 'En Proceso'), ('completado', 'Completado'), ('cancelado', 'Cancelado')], default='pendiente', max_length=20),
        ),
    ]
