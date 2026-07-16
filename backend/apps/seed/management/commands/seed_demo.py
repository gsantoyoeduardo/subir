"""Comando de gestión de Django para sembrar datos demo en SIPRO WMS.

Puebla la base de datos con información inicial mínima:
- Empresa, una sucursal demo con layout precargado
- Catálogo completo de permisos, roles y usuarios demo
"""

from decimal import Decimal
from django.core.management.base import BaseCommand
from apps.base import audit_signals
from src.infrastructure.models.empresa_model import Almacen, Empresa, Sucursal
from src.infrastructure.models.layout_model import Estante, Nivel, Ubicacion, Zona
from src.infrastructure.models.seguridad_model import Permiso, Rol, RolPermiso, Usuario, UsuarioRol


class Command(BaseCommand):
    help = 'Precarga datos demo para SIPRO WMS'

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
            self._seed_layout()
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
        self.stdout.write('  SIPRO WMS — Carga de Datos Demo')
        self.stdout.write('=' * 60)

    # ------------------------------------------------------------------
    # reset
    # ------------------------------------------------------------------

    def _reset_all(self):
        self.stdout.write('\n🗑  Eliminando datos existentes...')
        models = [
            Ubicacion, Nivel, Estante, Zona,
            UsuarioRol, RolPermiso,
            Almacen, Sucursal, Usuario, Rol, Permiso, Empresa,
        ]
        for model in models:
            model.objects.all().delete()
        self.stdout.write('  ✅ Datos eliminados.')

    # ------------------------------------------------------------------
    # empresa / sucursal / almacenes
    # ------------------------------------------------------------------

    def _seed_empresa(self):
        self._section('🏢 Empresa / Sucursal / Almacenes:')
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

        suc, _ = Sucursal.objects.get_or_create(
            idempresa=empresa, codigo='SD001',
            defaults={'nombre': 'Sucursal Demo', 'direccion': 'Av. Demo 123, Lima'},
        )
        self._log('📍', 'Sucursal', f'{suc.nombre} ({suc.codigo})')
        self._sucursal = suc

        alm1, _ = Almacen.objects.get_or_create(
            idsucursal=suc, codigo='ALM001',
            defaults={'nombre': 'Almacén Principal', 'descripcion': 'Almacén principal'},
        )
        alm2, _ = Almacen.objects.get_or_create(
            idsucursal=suc, codigo='ALM002',
            defaults={'nombre': 'Almacén Secundario', 'descripcion': 'Almacén secundario'},
        )
        self._log('🏬', 'Almacenes', f'{alm1.nombre}, {alm2.nombre}')
        self._almacen1 = alm1
        self._almacen2 = alm2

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
        self._log('🔑', 'Permisos creados', len(permisos_data))

    # ------------------------------------------------------------------
    # roles
    # ------------------------------------------------------------------

    def _seed_roles(self):
        self._section('👥 Roles y asignación de permisos:')
        empresa = self._empresa

        rol_admin, _ = self._safe_get_or_create(
            Rol, {'idempresa': empresa, 'nombre': 'Administrador'},
            {'descripcion': 'Acceso total al sistema'},
        )
        for permiso in self._permisos.values():
            RolPermiso.objects.get_or_create(idrol=rol_admin, idpermiso=permiso)
        self._log('👤', 'Rol', f'{rol_admin.nombre} ({len(self._permisos)} permisos)')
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
        self._log('👤', 'Rol', f'{rol_operario.nombre} ({len(operario_codes)} permisos)')
        self._rol_operario = rol_operario

    # ------------------------------------------------------------------
    # usuarios
    # ------------------------------------------------------------------

    def _seed_usuarios(self):
        self._section('👤 Usuarios:')
        usuarios_data = [
            ('gsant', 'admin123', 'Gersaint', 'Oyola', 'Admin de Empresa', 'admin_empresa', True, self._rol_admin),
            ('seranque', '1234operario', 'Seranque', '', 'Operario', 'operador', False, self._rol_operario),
            ('inonan', '1234admin', 'Inoñan', '', 'Admin de Empresa', 'admin_empresa', True, self._rol_admin),
        ]
        for usuario, password, nombres, apellidos, correo, tipo, staff, rol in usuarios_data:
            user, created = Usuario.objects.update_or_create(
                usuario=usuario,
                defaults={
                    'correo': f'{usuario}@sipro.com',
                    'nombres': nombres,
                    'apellidos': apellidos or usuario,
                    'idsucursal': self._sucursal,
                    'tipo_usuario': tipo,
                    'is_staff': staff,
                },
            )
            user.set_password(password)
            user.save(update_fields=['password'])
            UsuarioRol.objects.get_or_create(idusuario=user, idrol=rol)
            self._log('👤', 'Usuario', f'{user.usuario}')

    # ------------------------------------------------------------------
    # layout
    # ------------------------------------------------------------------

    def _seed_layout(self):
        self._section('🗺  Layout Sucursal Demo:')
        suc = self._sucursal
        alm1 = self._almacen1
        alm2 = self._almacen2

        # Zona sucursal
        z_suc, _ = Zona.objects.get_or_create(
            idsucursal=suc, tipo='sucursal',
            defaults={'nombre': 'Sucursal Demo', 'codigo': 'LAYOUT', 'x': 0, 'y': 0, 'ancho': 500, 'alto': 700, 'color': '#3b82f6'},
        )
        self._log('🏢', 'Zona Sucursal', f'{suc.nombre} 500×700')

        # Zona almacén principal
        z_alm1, _ = Zona.objects.get_or_create(
            idpadre=z_suc, idalmacen=alm1, tipo='almacen',
            defaults={'nombre': alm1.nombre, 'codigo': 'ALM1', 'x': 10, 'y': 10, 'ancho': 250, 'alto': 450, 'color': '#10b981'},
        )
        self._log('🏬', 'Zona Almacén', alm1.nombre)

        # Zonas hijas del almacén principal
        zonas_alm1_data = [
            ('REC-1', 'Recepción', 'recepcion', 20, 20, 50, 50, '#f59e0b'),
            ('DESP-1', 'Despacho', 'despacho', 20, 80, 50, 50, '#ef4444'),
            ('Z-A', 'Zona A', 'almacenamiento', 80, 20, 180, 350, '#6366f1'),
            ('CAM-1', 'Pasillo Central', 'camino', 60, 20, 20, 350, '#94a3b8'),
        ]
        z_alm1_hijas = []
        for codigo, nombre, tipo, x, y, ancho, alto, color in zonas_alm1_data:
            z, _ = Zona.objects.get_or_create(
                idpadre=z_alm1, codigo=codigo,
                defaults={'nombre': nombre, 'tipo': tipo, 'x': x, 'y': y, 'ancho': ancho, 'alto': alto, 'color': color},
            )
            z_alm1_hijas.append(z)
        self._log('🗺', 'Zonas Almacén 1', len(z_alm1_hijas))

        # Estantes Zona A
        zona_a1 = z_alm1_hijas[2]
        estantes_a1 = []
        for i, (x, y, lado) in enumerate([
            (10, 10, 'izquierda'), (10, 80, 'izquierda'), (10, 150, 'izquierda'), (10, 220, 'izquierda'), (10, 290, 'izquierda'),
            (140, 10, 'derecha'), (140, 80, 'derecha'), (140, 150, 'derecha'), (140, 220, 'derecha'), (140, 290, 'derecha'),
        ]):
            e, _ = Estante.objects.get_or_create(
                idzona=zona_a1, codigo=f'E-{i+1:02d}',
                defaults={'nombre': f'Estante A{i+1}', 'x': x, 'y': y, 'ancho': 20, 'alto': 40, 'lado': lado, 'cantidadniveles': 3},
            )
            estantes_a1.append(e)
            for k in range(1, 4):
                Nivel.objects.get_or_create(idestante=e, numero=k, defaults={'nombre': f'Nivel {k} — E-{i+1:02d}', 'altura': 10})
                for m in range(1, 3):
                    Ubicacion.objects.get_or_create(
                        codigo=f'E-{i+1:02d}-N{k}-U{m}',
                        defaults={'idnivel': Nivel.objects.get(idestante=e, numero=k), 'capacidadpeso': 200, 'capacidadvolumen': Decimal('2.50')},
                    )
        self._log('📦', 'Estantes Almacén 1', len(estantes_a1))

        # Zona almacén secundario
        z_alm2, _ = Zona.objects.get_or_create(
            idpadre=z_suc, idalmacen=alm2, tipo='almacen',
            defaults={'nombre': alm2.nombre, 'codigo': 'ALM2', 'x': 270, 'y': 10, 'ancho': 200, 'alto': 450, 'color': '#10b981'},
        )
        self._log('🏬', 'Zona Almacén', alm2.nombre)

        # Zonas hijas del almacén secundario
        zonas_alm2_data = [
            ('REC-2', 'Recepción', 'recepcion', 280, 20, 50, 50, '#f59e0b'),
            ('Z-B', 'Zona B', 'almacenamiento', 335, 20, 130, 350, '#6366f1'),
            ('CAM-2', 'Pasillo Central', 'camino', 320, 20, 15, 350, '#94a3b8'),
        ]
        for codigo, nombre, tipo, x, y, ancho, alto, color in zonas_alm2_data:
            Zona.objects.get_or_create(
                idpadre=z_alm2, codigo=codigo,
                defaults={'nombre': nombre, 'tipo': tipo, 'x': x, 'y': y, 'ancho': ancho, 'alto': alto, 'color': color},
            )

        # Estantes Zona B
        zona_b = Zona.objects.get(idpadre=z_alm2, codigo='Z-B')
        estantes_b = []
        for i, (x, y, lado) in enumerate([
            (10, 10, 'izquierda'), (10, 90, 'izquierda'), (10, 170, 'izquierda'), (10, 250, 'izquierda'),
            (90, 10, 'derecha'), (90, 90, 'derecha'), (90, 170, 'derecha'), (90, 250, 'derecha'),
        ]):
            idx = i + 11
            e, _ = Estante.objects.get_or_create(
                idzona=zona_b, codigo=f'E-{idx:02d}',
                defaults={'nombre': f'Estante B{i+1}', 'x': x, 'y': y, 'ancho': 20, 'alto': 40, 'lado': lado, 'cantidadniveles': 3},
            )
            estantes_b.append(e)
            for k in range(1, 4):
                Nivel.objects.get_or_create(idestante=e, numero=k, defaults={'nombre': f'Nivel {k} — E-{idx:02d}', 'altura': 10})
                for m in range(1, 3):
                    Ubicacion.objects.get_or_create(
                        codigo=f'E-{idx:02d}-N{k}-U{m}',
                        defaults={'idnivel': Nivel.objects.get(idestante=e, numero=k), 'capacidadpeso': 200, 'capacidadvolumen': Decimal('2.50')},
                    )
        self._log('📦', 'Estantes Almacén 2', len(estantes_b))
        self._log('📊', 'Niveles', Nivel.objects.count())
        self._log('📍', 'Ubicaciones', Ubicacion.objects.count())

    # ------------------------------------------------------------------
    # summary
    # ------------------------------------------------------------------

    def _print_summary(self):
        self.stdout.write('')
        self.stdout.write('=' * 60)
        self.stdout.write('  RESUMEN DE CARGA')
        self.stdout.write('=' * 60)
        for nombre, modelo in [
            ('Empresas', Empresa), ('Sucursales', Sucursal), ('Almacenes', Almacen),
            ('Permisos', Permiso), ('Roles', Rol), ('Usuarios', Usuario),
            ('Zonas', Zona), ('Estantes', Estante), ('Niveles', Nivel), ('Ubicaciones', Ubicacion),
        ]:
            count = modelo.objects.count()
            self.stdout.write(f'  {"✅" if count > 0 else "⚠"} {nombre}: {count}')
        self.stdout.write('')
        self.stdout.write('  🔐 Credenciales de acceso:')
        self.stdout.write('  ─────────────────────────────────')
        self.stdout.write('  Usuario        Contraseña       Rol')
        self.stdout.write('  ─────────────────────────────────')
        self.stdout.write('  gsant          admin123          Administrador')
        self.stdout.write('  seranque       1234operario      Operario')
        self.stdout.write('  inonan         1234admin         Administrador')
        self.stdout.write('  ─────────────────────────────────')
