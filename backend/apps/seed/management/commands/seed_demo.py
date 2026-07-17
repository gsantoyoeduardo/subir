"""Comando de gestión de Django para sembrar datos iniciales en SIPRO WMS.

Puebla la base de datos con:
- Empresa demo
- Catálogo completo de permisos, roles y superadmin
- Layout se crea manualmente desde el frontend
"""

from django.core.management.base import BaseCommand
from apps.base import audit_signals
from src.infrastructure.models.empresa_model import Empresa
from src.infrastructure.models.seguridad_model import Permiso, Rol, RolPermiso, Usuario, UsuarioRol


class Command(BaseCommand):
    help = 'Precarga datos iniciales para SIPRO WMS'

    def add_arguments(self, parser):
        parser.add_argument('--reset', action='store_true', help='Eliminar todo y recrear')

    def handle(self, *args, **options):
        audit_signals.AUDIT_ENABLED = False
        try:
            if options['reset']:
                self._reset_all()
            self._print_header()
            self._seed_empresa()
            self._seed_permisos()
            self._seed_roles()
            self._seed_usuarios()
            self._print_summary()
        finally:
            audit_signals.AUDIT_ENABLED = True

    # ------------------------------------------------------------------
    # helpers
    # ------------------------------------------------------------------

    def _log(self, emoji, label, count=None):
        if count is not None:
            self.stdout.write(f'  {emoji} {label}: {count}')
        else:
            self.stdout.write(f'  {emoji} {label}')

    def _section(self, title):
        self.stdout.write('')
        self.stdout.write(title)

    def _safe_get_or_create(self, model, lookup, defaults):
        existing = model.objects.filter(**lookup).first()
        if existing:
            return existing, False
        return model.objects.create(**{**lookup, **defaults}), True

    # ------------------------------------------------------------------
    # header
    # ------------------------------------------------------------------

    def _print_header(self):
        self.stdout.write('')
        self.stdout.write('=' * 60)
        self.stdout.write('  SIPRO WMS — Carga de Datos Iniciales')
        self.stdout.write('=' * 60)

    # ------------------------------------------------------------------
    # reset
    # ------------------------------------------------------------------

    def _reset_all(self):
        self.stdout.write('\n🗑  Eliminando datos existentes...')
        models = [
            UsuarioRol, RolPermiso,
            Usuario, Rol, Permiso, Empresa,
        ]
        for model in models:
            model.objects.all().delete()
        self.stdout.write('  ✅ Datos eliminados.')

    # ------------------------------------------------------------------
    # empresa
    # ------------------------------------------------------------------

    def _seed_empresa(self):
        self._section('🏢 Empresa:')
        empresa, _ = Empresa.objects.get_or_create(
            ruc='20123456789',
            defaults={
                'razonsocial': 'SIPRO Demo S.A.C.',
                'nombrecomercial': 'SIPRO Demo',
                'correo': 'contacto@siprodemo.pe',
                'telefono': '01-555-0100',
                'direccion': 'Av. Los Almacenes 123, Lima',
            },
        )
        self._log('🏢', 'Empresa', empresa.razonsocial)
        self._empresa = empresa

    # ------------------------------------------------------------------
    # permisos
    # ------------------------------------------------------------------

    def _seed_permisos(self):
        self._section('🔑 Permisos:')
        permisos_data = [
            ('ver_empresa', 'Ver Empresas', 'Visualizar listado y detalle de empresas'),
            ('crear_empresa', 'Crear Empresas', 'Registrar nuevas empresas'),
            ('editar_empresa', 'Editar Empresas', 'Modificar datos de empresas'),
            ('eliminar_empresa', 'Eliminar Empresas', 'Desactivar empresas'),
            ('ver_sucursal', 'Ver Sucursales', 'Visualizar sucursales'),
            ('crear_sucursal', 'Crear Sucursales', 'Registrar nuevas sucursales'),
            ('editar_sucursal', 'Editar Sucursales', 'Modificar sucursales'),
            ('eliminar_sucursal', 'Eliminar Sucursales', 'Desactivar sucursales'),
            ('ver_almacen', 'Ver Almacenes', 'Visualizar almacenes'),
            ('crear_almacen', 'Crear Almacenes', 'Registrar nuevos almacenes'),
            ('editar_almacen', 'Editar Almacenes', 'Modificar almacenes'),
            ('eliminar_almacen', 'Eliminar Almacenes', 'Desactivar almacenes'),
            ('ver_seguridad', 'Ver Seguridad', 'Visualizar usuarios, roles y permisos'),
            ('gestionar_seguridad', 'Gestionar Seguridad', 'Crear/editar usuarios, roles y permisos'),
            ('ver_layout', 'Ver Layout', 'Visualizar layout del almacén'),
            ('gestionar_layout', 'Gestionar Layout', 'Crear/editar zonas, caminos y estantes'),
            ('ver_inventario', 'Ver Inventario', 'Visualizar productos, stock y kardex'),
            ('gestionar_inventario', 'Gestionar Inventario', 'Crear/editar productos, lotes y stock'),
            ('ver_picking', 'Ver Picking', 'Visualizar órdenes de picking'),
            ('gestionar_picking', 'Gestionar Picking', 'Crear/editar órdenes y reportar incidencias'),
            ('ver_transferencia', 'Ver Transferencias', 'Visualizar transferencias'),
            ('gestionar_transferencia', 'Gestionar Transferencias', 'Crear/enviar/recibir transferencias'),
            ('ver_dashboard', 'Ver Dashboard', 'Visualizar KPIs y estadísticas'),
        ]
        self._permisos = {}
        for codigo, nombre, descripcion in permisos_data:
            p, created = Permiso.objects.get_or_create(
                codigo=codigo, defaults={'nombre': nombre, 'descripcion': descripcion},
            )
            self._permisos[codigo] = p
        self._log('🔑', 'Permisos', len(permisos_data))

    # ------------------------------------------------------------------
    # roles
    # ------------------------------------------------------------------

    def _seed_roles(self):
        self._section('👥 Roles:')
        empresa = self._empresa

        rol_admin, _ = self._safe_get_or_create(
            Rol, {'idempresa': empresa, 'nombre': 'Administrador'},
            {'descripcion': 'Acceso total al sistema'},
        )
        for permiso in self._permisos.values():
            RolPermiso.objects.get_or_create(idrol=rol_admin, idpermiso=permiso)
        self._log('👤', 'Administrador', f'{len(self._permisos)} permisos')
        self._rol_admin = rol_admin

        operario_codes = [
            'ver_dashboard', 'ver_inventario', 'ver_picking',
            'gestionar_picking', 'ver_layout',
        ]
        rol_operario, _ = self._safe_get_or_create(
            Rol, {'idempresa': empresa, 'nombre': 'Operario'},
            {'descripcion': 'Operario de almacén'},
        )
        for key in operario_codes:
            RolPermiso.objects.get_or_create(idrol=rol_operario, idpermiso=self._permisos[key])
        self._log('👤', 'Operario', f'{len(operario_codes)} permisos')
        self._rol_operario = rol_operario

    # ------------------------------------------------------------------
    # usuarios
    # ------------------------------------------------------------------

    def _seed_usuarios(self):
        self._section('👤 Usuario Superadmin:')
        user, created = Usuario.objects.update_or_create(
            usuario='gsantoyoeduardo',
            defaults={
                'correo': 'gsantoyoeduardo@sipro.com',
                'nombres': 'Eduardo Gines',
                'apellidos': 'Santoyo',
                'tipo_usuario': 'admin_empresa',
                'is_staff': True,
                'is_superuser': True,
            },
        )
        user.set_password('admin123')
        user.save(update_fields=['password'])
        UsuarioRol.objects.get_or_create(idusuario=user, idrol=self._rol_admin)
        self._log('👤', 'Superadmin', f'{user.usuario} — Eduardo Gines Santoyo')

    # ------------------------------------------------------------------
    # layout (vacío — se crea manualmente desde el frontend)
    # ------------------------------------------------------------------

    # ------------------------------------------------------------------
    # summary
    # ------------------------------------------------------------------

    def _print_summary(self):
        self.stdout.write('')
        self.stdout.write('=' * 60)
        self.stdout.write('  RESUMEN DE CARGA')
        self.stdout.write('=' * 60)
        for nombre, modelo in [
            ('Empresas', Empresa),
            ('Permisos', Permiso), ('Roles', Rol), ('Usuarios', Usuario),
        ]:
            count = modelo.objects.count()
            self.stdout.write(f'  {"✅" if count > 0 else "⚠"} {nombre}: {count}')
        self.stdout.write('')
        self.stdout.write('  🔐 Acceso Superadmin:')
        self.stdout.write('  ─────────────────────────────────')
        self.stdout.write('  Usuario:       gsantoyoeduardo')
        self.stdout.write('  Contraseña:    admin123')
        self.stdout.write('  Nombre:        Eduardo Gines Santoyo')
        self.stdout.write('  ─────────────────────────────────')
