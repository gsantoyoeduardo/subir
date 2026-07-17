from django.db import migrations


def seed_tipos(apps, schema_editor):
    TipoZona = apps.get_model('layout', 'TipoZona')
    tipos = [
        ('almacen', 'Almacén', 'Área de almacenamiento principal', '#3b82f6', True),
        ('recepcion', 'Recepción', 'Área de recepción de mercancía', '#f59e0b', False),
        ('despacho', 'Despacho', 'Área de despacho y envíos', '#10b981', False),
        ('devoluciones', 'Devoluciones', 'Área de gestión de devoluciones', '#ef4444', False),
    ]
    for codigo, nombre, descripcion, color, requiere_almacen in tipos:
        TipoZona.objects.get_or_create(
            codigo=codigo,
            defaults=dict(
                nombre=nombre,
                descripcion=descripcion,
                color=color,
                requiere_almacen=requiere_almacen,
            )
        )


class Migration(migrations.Migration):

    dependencies = [
        ('layout', '0005_tipozona'),
    ]

    operations = [
        migrations.RunPython(seed_tipos),
    ]
