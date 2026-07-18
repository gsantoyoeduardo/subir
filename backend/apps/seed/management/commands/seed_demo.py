"""Comando de gestión de Django para sembrar datos iniciales en SIPRO WMS.

Puebla la base de datos con:
- Empresa demo
- Catálogo completo de permisos, roles y superadmin
- Layout se crea manualmente desde el frontend
"""

from django.core.management.base import BaseCommand
from apps.base import audit_signals
from src.infrastructure.models.empresa_model import Empresa, Sucursal, Almacen
from src.infrastructure.models.layout_model import Zona, Estante, Nivel, Ubicacion, NodoRuta, AristaRuta, Camino
from src.infrastructure.models.inventario_model import Categoria, Producto, Lote, Inventario, PresentacionProducto
from src.infrastructure.models.seguridad_model import Permiso, Rol, RolPermiso, Usuario, UsuarioRol
from src.infrastructure.models.picking_model import TipoVehiculo, Vehiculo
from apps.layout.services import generar_grafo_rutas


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
            self._seed_layout_suc002()
            self._seed_productos_demo()
            self._seed_vehiculos()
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
            Inventario, PresentacionProducto, Lote, Producto, Categoria,
            AristaRuta, NodoRuta, Camino,
            Ubicacion, Nivel, Estante, Zona,
            UsuarioRol, RolPermiso,
            Sucursal, Usuario, Rol, Permiso, Empresa,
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
        grupos_data = [
            ('grp_empresa', 'Empresa', 'Gestión de empresas'),
            ('grp_sucursal', 'Sucursal', 'Gestión de sucursales'),
            ('grp_almacen', 'Almacén', 'Gestión de almacenes'),
            ('grp_seguridad', 'Seguridad', 'Gestión de usuarios, roles y permisos'),
            ('grp_layout', 'Layout', 'Gestión de layout del almacén'),
            ('grp_inventario', 'Inventario', 'Gestión de inventario'),
            ('grp_picking', 'Picking', 'Gestión de picking'),
            ('grp_transferencia', 'Transferencias', 'Gestión de transferencias'),
            ('grp_dashboard', 'Dashboard', 'Panel de control'),
        ]
        self._permisos = {}
        for codigo, nombre, descripcion in grupos_data:
            p, _ = Permiso.objects.get_or_create(
                codigo=codigo, defaults={'nombre': nombre, 'descripcion': descripcion},
            )
            self._permisos[codigo] = p

        permisos_data = [
            ('ver_empresa', 'Ver Empresas', 'Visualizar listado y detalle de empresas', 'grp_empresa'),
            ('crear_empresa', 'Crear Empresas', 'Registrar nuevas empresas', 'grp_empresa'),
            ('editar_empresa', 'Editar Empresas', 'Modificar datos de empresas', 'grp_empresa'),
            ('eliminar_empresa', 'Eliminar Empresas', 'Desactivar empresas', 'grp_empresa'),
            ('ver_sucursal', 'Ver Sucursales', 'Visualizar sucursales', 'grp_sucursal'),
            ('crear_sucursal', 'Crear Sucursales', 'Registrar nuevas sucursales', 'grp_sucursal'),
            ('editar_sucursal', 'Editar Sucursales', 'Modificar sucursales', 'grp_sucursal'),
            ('eliminar_sucursal', 'Eliminar Sucursales', 'Desactivar sucursales', 'grp_sucursal'),
            ('ver_almacen', 'Ver Almacenes', 'Visualizar almacenes', 'grp_almacen'),
            ('crear_almacen', 'Crear Almacenes', 'Registrar nuevos almacenes', 'grp_almacen'),
            ('editar_almacen', 'Editar Almacenes', 'Modificar almacenes', 'grp_almacen'),
            ('eliminar_almacen', 'Eliminar Almacenes', 'Desactivar almacenes', 'grp_almacen'),
            ('ver_seguridad', 'Ver Seguridad', 'Visualizar usuarios, roles y permisos', 'grp_seguridad'),
            ('gestionar_seguridad', 'Gestionar Seguridad', 'Crear/editar usuarios, roles y permisos', 'grp_seguridad'),
            ('ver_layout', 'Ver Layout', 'Visualizar layout del almacén', 'grp_layout'),
            ('gestionar_layout', 'Gestionar Layout', 'Crear/editar zonas, caminos y estantes', 'grp_layout'),
            ('ver_inventario', 'Ver Inventario', 'Visualizar productos, stock y kardex', 'grp_inventario'),
            ('gestionar_inventario', 'Gestionar Inventario', 'Crear/editar productos, lotes y stock', 'grp_inventario'),
            ('ver_picking', 'Ver Picking', 'Visualizar órdenes de picking', 'grp_picking'),
            ('gestionar_picking', 'Gestionar Picking', 'Crear/editar órdenes y reportar incidencias', 'grp_picking'),
            ('ver_transferencia', 'Ver Transferencias', 'Visualizar transferencias', 'grp_transferencia'),
            ('gestionar_transferencia', 'Gestionar Transferencias', 'Crear/enviar/recibir transferencias', 'grp_transferencia'),
            ('ver_dashboard', 'Ver Dashboard', 'Visualizar KPIs y estadísticas', 'grp_dashboard'),
        ]
        for codigo, nombre, descripcion, grupo_codigo in permisos_data:
            p, _ = Permiso.objects.get_or_create(
                codigo=codigo,
                defaults={
                    'nombre': nombre,
                    'descripcion': descripcion,
                    'idpadre': self._permisos[grupo_codigo],
                },
            )
            if p.idpadre_id != self._permisos[grupo_codigo].idpermiso:
                p.idpadre = self._permisos[grupo_codigo]
                p.save(update_fields=['idpadre'])
            self._permisos[codigo] = p
        self._log('🔑', 'Permisos', len(permisos_data) + len(grupos_data))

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

        supervisor_codes = [
            'ver_dashboard', 'ver_inventario', 'ver_picking', 'gestionar_picking',
            'ver_layout', 'ver_sucursal', 'ver_almacen',
        ]
        rol_supervisor, _ = self._safe_get_or_create(
            Rol, {'idempresa': empresa, 'nombre': 'Supervisor'},
            {'descripcion': 'Supervisor de sucursal'},
        )
        for key in supervisor_codes:
            RolPermiso.objects.get_or_create(idrol=rol_supervisor, idpermiso=self._permisos[key])
        self._log('👤', 'Supervisor', f'{len(supervisor_codes)} permisos')
        self._rol_supervisor = rol_supervisor

    # ------------------------------------------------------------------
    # usuarios
    # ------------------------------------------------------------------

    def _seed_usuarios(self):
        self._section('👤 Usuarios:')

        suc002, _ = Sucursal.objects.get_or_create(
            idempresa=self._empresa, codigo='SUC-002',
            defaults={'nombre': 'Sucursal 1', 'direccion': ''},
        )

        Almacen.objects.get_or_create(
            idsucursal=suc002, codigo='ALM-001',
            defaults={'nombre': 'Almacen 1', 'ancho': 55, 'alto': 30, 'capacidadmaxima': 3000},
        )
        Almacen.objects.get_or_create(
            idsucursal=suc002, codigo='ALM-002',
            defaults={'nombre': 'Zona Picking', 'ancho': 40, 'alto': 30, 'capacidadmaxima': 2000},
        )

        # Superadmin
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

        # Supervisor
        user, created = Usuario.objects.update_or_create(
            usuario='gsernaque',
            defaults={
                'correo': 'gsernaque@sipro.com',
                'nombres': 'Genaro',
                'apellidos': 'Sernaque Suares',
                'idsucursal': suc002,
                'tipo_usuario': 'operador',
                'is_staff': False,
            },
        )
        user.set_password('supervisor123')
        user.save(update_fields=['password'])
        UsuarioRol.objects.get_or_create(idusuario=user, idrol=self._rol_supervisor)
        self._log('👤', 'Supervisor', f'{user.usuario} — Genaro Sernaque Suares')

        # Operarios
        operarios = [
            ('sebastianpick', 'operador123', 'Encarnacion', 'Inoñan Siesquen'),
            ('mathiaspick', 'operador123', 'Villazón Sosa', 'Mathias'),
            ('barretopicker', 'operador123', 'Barreto', 'Montenegro'),
        ]
        for usuario, password, nombres, apellidos in operarios:
            user, created = Usuario.objects.update_or_create(
                usuario=usuario,
                defaults={
                    'correo': f'{usuario}@sipro.com',
                    'nombres': nombres,
                    'apellidos': apellidos,
                    'idsucursal': suc002,
                    'tipo_usuario': 'operador',
                    'is_staff': False,
                },
            )
            user.set_password(password)
            user.save(update_fields=['password'])
            UsuarioRol.objects.get_or_create(idusuario=user, idrol=self._rol_operario)
            self._log('👤', 'Operario', f'{user.usuario} — {nombres} {apellidos}')

    # ------------------------------------------------------------------
    # layout SUC-002
    # ------------------------------------------------------------------

    def _seed_layout_suc002(self):
        self._section('🗺  Layout Sucursal SUC-002:')
        suc002 = Sucursal.objects.filter(codigo='SUC-002').first()
        if not suc002:
            self._log('⚠', 'SUC-002 no encontrada')
            return
        empresa = self._empresa
        self._log('📍', 'Sucursal', f'{suc002.nombre} (SUC-002)')
        sid = str(suc002.idsucursal)

        import json
        zonas_data = [
            (None, 'sucursal', 'Sucursal 1', 100, 100, 9900, 7900, '#5e5e5e',
                [[100, 100], [10000, 100], [10000, 8000], [100, 8000], [100, 100]],
                {'color': '#5e5e5e', 'grosor': 3, 'puertas': []}),
            (None, 'almacen', 'Almacen 1', 3600, 200, 5500, 3000, '#2fca3a',
                [[3600, 200], [9100, 200], [9100, 3200], [3600, 3200], [3600, 200]],
                {'color': '#2fca3a', 'grosor': 2,
                 'puertas': [{'ancho': 5, 'color': '#2fca3a', 'offset': 0.5, 'aristaindex': 3}, {'ancho': 5, 'color': '#2fca3a', 'offset': 0.5, 'aristaindex': 2}]}),
            (None, 'almacen', 'Zona Picking', 3700, 3850, 4000, 3000, '#3b82f6',
                [[3700, 3850], [7700, 3850], [7700, 6850], [3700, 6850], [3700, 3850]],
                {'color': '#3b82f6', 'grosor': 2,
                 'puertas': [{'ancho': 5, 'color': '#3b82f6', 'offset': 0.5, 'aristaindex': 2}, {'ancho': 5, 'color': '#3b82f6', 'offset': 0.5, 'aristaindex': 0}]}),
            (None, 'devoluciones', 'Devoluciones', 200, 6200, 1800, 1600, '#ef4444',
                [[200, 6200], [2000, 6200], [2000, 7800], [200, 7800], [200, 6200]],
                {'color': '#ef4444', 'grosor': 2,
                 'puertas': [{'ancho': 5, 'color': '#ef4444', 'offset': 0.5, 'aristaindex': 1}]}),
            (None, 'recepcion', 'Zona A Recepcion', 200, 200, 3000, 3000, '#f59e0b',
                [[200, 200], [3200, 200], [3200, 3200], [2200, 3200], [2200, 2300], [200, 2300], [200, 200]],
                {'color': '#f59e0b', 'grosor': 2,
                 'puertas': [{'ancho': 5, 'color': '#f59e0b', 'offset': 0.5, 'aristaindex': 1}]}),
            (None, 'despacho', 'Despacho', 8300, 4000, 1500, 3500, '#8b0980',
                [[8300, 4000], [9800, 4000], [9800, 7500], [8300, 7500], [8300, 4000]],
                {'color': '#8b0980', 'grosor': 2,
                 'puertas': [{'ancho': 5, 'color': '#8b0980', 'offset': 0.5, 'aristaindex': 3}]}),
        ]

        z_refs = {}
        for padre, tipo, nombre, x, y, ancho, alto, color, pts, perim_meta in zonas_data:
            perim_full = {'puntos': pts, **perim_meta}
            kwargs = {
                'nombre': nombre, 'tipo': tipo, 'x': x, 'y': y, 'ancho': ancho, 'alto': alto,
                'color': color, 'perimetro': perim_full,
            }
            z = Zona.objects.filter(idsucursal=suc002, x=x, y=y).first()
            if not z:
                z = Zona.objects.create(idsucursal=suc002, **kwargs)
            z_refs[tipo + '_' + nombre.replace(' ', '')] = z

        self._log('🗺', 'Zonas', len(zonas_data))

        # Vincular zonas con almacenes
        almacen_alm1 = Almacen.objects.filter(idsucursal=suc002, codigo='ALM-001').first()
        almacen_pick = Almacen.objects.filter(idsucursal=suc002, codigo='ALM-002').first()
        zona_alm1 = z_refs.get('almacen_Almacen1')
        zona_pick = z_refs.get('almacen_ZonaPicking')
        if zona_alm1 and almacen_alm1:
            zona_alm1.idalmacen = almacen_alm1
            zona_alm1.save(update_fields=['idalmacen'])
        if zona_pick and almacen_pick:
            zona_pick.idalmacen = almacen_pick
            zona_pick.save(update_fields=['idalmacen'])

        # Estantes (13)
        almacen1 = z_refs.get('almacen_Almacen1', next(iter(z_refs.values())))
        picking = z_refs.get('almacen_ZonaPicking', almacen1)
        est_data = [
            # Almacen 1 (8)
            ('EST-005', 'Estante 5', almacen1, 4100, 2100, 1600, 400, 300, 'izquierda', 4, '#454a96', 8, 55.00),
            ('EST-006', 'Estante 6', almacen1, 4100, 2400, 1600, 400, 300, 'izquierda', 4, '#454a96', 4, 55.00),
            ('EST-007', 'Estante 7', almacen1, 6600, 2100, 1600, 400, 300, 'izquierda', 4, '#454a96', 4, 55.00),
            ('EST-008', 'Estante 8', almacen1, 6600, 2400, 1600, 400, 300, 'izquierda', 4, '#454a96', 4, 55.00),
            ('EST-001', 'Estante 1', almacen1, 4100, 700, 1600, 400, 300, 'izquierda', 4, '#454a96', 8, 55.00),
            ('EST-002', 'Estante 2', almacen1, 4100, 1000, 1600, 400, 300, 'izquierda', 4, '#454a96', 8, 55.00),
            ('EST-003', 'Estante 3', almacen1, 6600, 700, 1600, 400, 300, 'izquierda', 4, '#454a96', 4, 55.00),
            ('EST-004', 'Estante 4', almacen1, 6600, 1000, 1600, 400, 300, 'izquierda', 4, '#454a96', 4, 55.00),
            # Zona Picking (5) — usan perímetros reales porque son verticales/rotados
            ('EST-009', 'Estante 9', picking, 4000, 4000, 2500, 300, 300, 'derecha', 3, '#000114', 5, 120.00,
                [[4000, 4000], [4300, 4000], [4300, 6500], [4000, 6500]]),
            ('EST-010', 'Estante 10', picking, 4600, 4000, 2500, 300, 300, 'derecha', 3, '#000114', 5, 120.00,
                [[4600, 4000], [4900, 4000], [4900, 6500], [4600, 6500]]),
            ('EST-011', 'Estante 11', picking, 5200, 4000, 2500, 300, 300, 'derecha', 3, '#000114', 5, 120.00,
                [[5200, 4000], [5500, 4000], [5500, 6500], [5200, 6500]]),
            ('EST-012', 'Estante 12', picking, 5900, 4150, 1700, 300, 300, 'derecha', 3, '#000114', 5, 120.00,
                [[5900, 4150], [7600, 4150], [7600, 4450], [5900, 4450]]),
            ('EST-013', 'Estante 13', picking, 5900, 4750, 1700, 300, 300, 'derecha', 3, '#000114', 5, 120.00,
                [[5900, 4750], [7600, 4750], [7600, 5050], [5900, 5050]]),
        ]

        for row in est_data:
            if len(row) == 14:
                codigo, nombre, zona, x, y, ancho, alto, profundidad, lado, ct_niveles, color, ct_espacios, peso, real_pts = row
            else:
                codigo, nombre, zona, x, y, ancho, alto, profundidad, lado, ct_niveles, color, ct_espacios, peso = row
                real_pts = None

            perim = {
                'puntos': real_pts if real_pts else [[x, y], [x + ancho, y], [x + ancho, y + profundidad], [x, y + profundidad]],
                'color': color, 'grosor': 2,
            }
            e, _ = Estante.objects.get_or_create(
                idzona=zona, codigo=codigo,
                defaults={
                    'nombre': nombre, 'x': x, 'y': y, 'ancho': ancho, 'alto': alto,
                    'profundidad': profundidad, 'lado': lado, 'cantidadniveles': ct_niveles,
                    'perimetro': perim,
                },
            )
            for n in range(1, ct_niveles + 1):
                nivel, _ = Nivel.objects.get_or_create(
                    idestante=e, numero=n,
                    defaults={'nombre': f'Nivel {n}', 'altura': 100},
                )
                for u in range(1, ct_espacios + 1):
                    ub_x = int((u - 1) * ancho / ct_espacios)
                    Ubicacion.objects.get_or_create(
                        idnivel=nivel, codigo=f'{codigo}-N{n}-U{u}',
                        defaults={'capacidadpeso': peso, 'x': ub_x, 'y': 0, 'estado_ubicacion': 'disponible'},
                    )

        self._log('📦', 'Estantes', len(est_data))
        self._log('📊', 'Niveles', Nivel.objects.count())
        self._log('📍', 'Ubicaciones', Ubicacion.objects.count())

        # Caminos (14)
        caminos_data = [
            ([{"x": 3400, "y": 100, "conexiones": [1]}, {"x": 3400, "y": 7750, "conexiones": [0, 2]},
              {"x": 3400, "y": 7750, "conexiones": [1]}], 30, '#5e5e5e'),
            ([{"x": 3200, "y": 1700, "conexiones": [1]}, {"x": 8500, "y": 1700, "conexiones": [0, 2]},
              {"x": 8500, "y": 2950, "conexiones": [1, 3]}, {"x": 3850, "y": 2950, "conexiones": [2, 4]},
              {"x": 3850, "y": 450, "conexiones": [3, 5]}, {"x": 8500, "y": 450, "conexiones": [4, 6]},
              {"x": 8500, "y": 1700, "conexiones": [5]}], 30, '#5e5e5e'),
            ([{"x": 3400, "y": 3550, "conexiones": [1]}, {"x": 7950, "y": 3550, "conexiones": [0, 2]},
              {"x": 7950, "y": 7000, "conexiones": [1, 3]}, {"x": 1950, "y": 7000, "conexiones": [2]}], 30, '#5e5e5e'),
            ([{"x": 5700, "y": 3550, "conexiones": [1]}, {"x": 5700, "y": 7000, "conexiones": [0]}], 30, '#5e5e5e'),
            ([{"x": 5700, "y": 3950, "conexiones": []}], 30, '#5e5e5e'),
            ([{"x": 5700, "y": 3950, "conexiones": [1]}, {"x": 7550, "y": 3950, "conexiones": [0]}], 30, '#5e5e5e'),
            ([{"x": 5700, "y": 3950, "conexiones": [1]}, {"x": 3900, "y": 3950, "conexiones": [0]}], 30, '#5e5e5e'),
            ([{"x": 3900, "y": 3950, "conexiones": [1]}, {"x": 3900, "y": 6600, "conexiones": [0, 2]},
              {"x": 5700, "y": 6600, "conexiones": [1]}], 30, '#5e5e5e'),
            ([{"x": 4450, "y": 3950, "conexiones": [1]}, {"x": 4450, "y": 6600, "conexiones": [0]}], 30, '#5e5e5e'),
            ([{"x": 5100, "y": 3950, "conexiones": [1]}, {"x": 5100, "y": 6600, "conexiones": [0]}], 30, '#5e5e5e'),
            ([{"x": 5700, "y": 4600, "conexiones": [1]}, {"x": 7550, "y": 4600, "conexiones": [0]}], 30, '#5e5e5e'),
            ([{"x": 5700, "y": 5200, "conexiones": [1]}, {"x": 7600, "y": 5200, "conexiones": [0]}], 30, '#5e5e5e'),
            ([{"x": 6300, "y": 3550, "conexiones": [1]}, {"x": 6300, "y": 2950, "conexiones": [0]}], 30, '#5e5e5e'),
            ([{"x": 6150, "y": 2950, "conexiones": [1]}, {"x": 6150, "y": 450, "conexiones": [0]}], 30, '#5e5e5e'),
        ]
        for pts, grosor, color in caminos_data:
            if not Camino.objects.filter(idsucursal=suc002, grosor=grosor, color=color, puntos=pts).exists():
                Camino.objects.create(idsucursal=suc002, puntos=pts, grosor=grosor, color=color)
        self._log('🛤', 'Caminos', len(caminos_data))

        try:
            result = generar_grafo_rutas(str(suc002.idsucursal))
            self._log('⛓', 'NodoRuta', result.get('nodos_creados', 0))
            self._log('🔗', 'AristaRuta', result.get('aristas_creadas', 0))
        except Exception as e:
            self._log('⚠', f'Error generando nodos: {e}')
        self._log('⛓', 'NodoRuta', NodoRuta.objects.filter(idsucursal=suc002).count())

    # ------------------------------------------------------------------
    # productos demo
    # ------------------------------------------------------------------

    def _seed_productos_demo(self):
        import math, random, uuid
        from datetime import datetime, timedelta
        self._section('📦 Productos Demo (10):')

        # Crear categoría base
        cat, _ = Categoria.objects.get_or_create(
            nombre='General',
            defaults={'descripcion': 'Categoría general'},
        )

        suc = Sucursal.objects.filter(codigo='SUC-002').first()
        if not suc:
            self._log('⚠', 'SUC-002 no encontrada, saltando productos')
            return

        productos_demo = [
            ('PROD-001', 'Tornillos M6×30', 30, 20, 15, 0.5, 100),
            ('PROD-002', 'Tuercas M6', 25, 15, 10, 0.3, 200),
            ('PROD-003', 'Arandelas planas 6mm', 20, 10, 8, 0.2, 500),
            ('PROD-004', 'Clavos 2 pulgadas', 35, 25, 20, 1.0, 100),
            ('PROD-005', 'Pegamento PVC 250ml', 15, 10, 8, 0.8, 12),
            ('PROD-006', 'Cinta aislante', 10, 10, 10, 0.4, 24),
            ('PROD-007', 'Bisagras 3"', 20, 15, 5, 0.6, 50),
            ('PROD-008', 'Empaques goma', 15, 15, 5, 0.3, 200),
            ('PROD-009', 'Rodamientos 6202', 10, 10, 8, 0.9, 10),
            ('PROD-010', 'Cables UTP 1m', 25, 15, 5, 0.7, 100),
        ]

        ubicaciones = list(Ubicacion.objects.filter(idnivel__idestante__idzona__idsucursal=suc))
        if not ubicaciones:
            self._log('⚠', 'Sin ubicaciones, saltando inventario')
            return

        for codigo, nombre, ancho, alto, profundo, peso, unid_presentacion in productos_demo:
            p, _ = Producto.objects.get_or_create(
                codigo=codigo,
                defaults={
                    'nombre': nombre, 'idcategoria': cat, 'unidad_medida': 'caja',
                    'peso': peso, 'volumen': ancho * alto * profundo,
                    'precio_costo': round(peso * 10, 2), 'precio_venta': round(peso * 15, 2),
                    'stock_minimo': 5, 'stock_maximo': 200,
                },
            )
            pres, _ = PresentacionProducto.objects.get_or_create(
                idproducto=p, nombre=nombre,
                defaults={
                    'tipo': 'caja', 'ancho_cm': ancho, 'alto_cm': alto, 'profundo_cm': profundo,
                    'unidades_por_presentacion': unid_presentacion,
                },
            )
            lot, _ = Lote.objects.get_or_create(
                idproducto=p, numero_lote=f'LOTE-{codigo}',
                defaults={
                    'fecha_produccion': datetime.now() - timedelta(days=random.randint(10, 90)),
                    'fecha_vencimiento': datetime.now() + timedelta(days=365),
                    'cantidad_inicial': 100, 'cantidad_actual': 100,
                },
            )

            # Distribuir en 2-4 ubicaciones
            asignadas = random.sample(ubicaciones, min(random.randint(2, 4), len(ubicaciones)))
            for ub in asignadas:
                nivel = ub.idnivel
                estante = nivel.idestante
                ct_espacios = Ubicacion.objects.filter(idnivel=nivel).count()
                ancho_espacio = estante.ancho / max(ct_espacios, 1)
                columnas = max(1, int(ancho_espacio / max(ancho, 1)))
                filas = max(1, int(estante.profundidad / max(profundo, 1)))
                capas = max(1, int(nivel.altura / max(alto, 1)))
                capacidad = columnas * filas * capas
                cant = random.randint(max(1, int(capacidad * 0.3)), max(2, int(capacidad * 0.7)))
                if peso > 0 and ub.capacidadpeso and ub.capacidadpeso > 0:
                    cant = min(cant, int(float(ub.capacidadpeso) / peso))
                if cant > 0:
                    Inventario.objects.get_or_create(
                        idproducto=p, idlote=lot, idubicacion=ub,
                        defaults={'cantidad': cant},
                    )
                    if ub.estado_ubicacion == 'disponible':
                        ub.estado_ubicacion = 'ocupada'
                        ub.save()

        self._log('📦', 'Productos', Producto.objects.count())
        self._log('📋', 'Presentaciones', PresentacionProducto.objects.count())
        self._log('🏷', 'Lotes', Lote.objects.count())
        self._log('📊', 'Inventario', Inventario.objects.count())

    # ------------------------------------------------------------------
    # vehículos
    # ------------------------------------------------------------------

    def _seed_vehiculos(self):
        self._section('🚛 VEHÍCULOS DE ALMACÉN')
        sucursal = Sucursal.objects.first()
        if not sucursal:
            self._log('⚠', 'No hay sucursales, omitiendo vehículos')
            return

        tipos_data = [
            {'nombre': 'Carrito Manual', 'descripcion': 'Carrito de mano para picking ligero', 'largo_cm': 120, 'ancho_cm': 60, 'alto_cm': 170, 'capacidad_peso_kg': 300, 'capacidad_volumen_m3': 0.5, 'icono': '🛒'},
            {'nombre': 'Transpaleta', 'descripcion': 'Transpaleta eléctrica para pallets', 'largo_cm': 180, 'ancho_cm': 80, 'alto_cm': 120, 'capacidad_peso_kg': 1500, 'capacidad_volumen_m3': 1.0, 'icono': '🚜'},
            {'nombre': 'Montacargas', 'descripcion': 'Montacargas para cargas pesadas y alturas', 'largo_cm': 250, 'ancho_cm': 120, 'alto_cm': 220, 'capacidad_peso_kg': 2000, 'capacidad_volumen_m3': 1.5, 'icono': '🏗️'},
            {'nombre': 'Preparador de Pedidos', 'descripcion': 'Vehículo preparado para picking en altura', 'largo_cm': 200, 'ancho_cm': 100, 'alto_cm': 300, 'capacidad_peso_kg': 500, 'capacidad_volumen_m3': 0.8, 'icono': '📦'},
        ]
        tipos_creados = []
        for td in tipos_data:
            obj, created = self._safe_get_or_create(TipoVehiculo, {'nombre': td['nombre']}, td)
            tipos_creados.append(obj)
        self._log('🚛', 'Tipos de Vehículo', TipoVehiculo.objects.count())

        vehiculos_data = [
            {'codigo': 'VH-001', 'idsucursal': sucursal, 'idtipovehiculo': tipos_creados[0], 'estado_vehiculo': 'disponible'},
            {'codigo': 'VH-002', 'idsucursal': sucursal, 'idtipovehiculo': tipos_creados[0], 'estado_vehiculo': 'disponible'},
            {'codigo': 'VH-003', 'idsucursal': sucursal, 'idtipovehiculo': tipos_creados[1], 'estado_vehiculo': 'disponible'},
            {'codigo': 'VH-004', 'idsucursal': sucursal, 'idtipovehiculo': tipos_creados[2], 'estado_vehiculo': 'mantenimiento'},
        ]
        for vd in vehiculos_data:
            self._safe_get_or_create(Vehiculo, {'codigo': vd['codigo'], 'idsucursal': vd['idsucursal']}, vd)
        self._log('🚛', 'Vehículos', Vehiculo.objects.count())

    # ------------------------------------------------------------------
    # summary
    # ------------------------------------------------------------------

    def _print_summary(self):
        self.stdout.write('')
        self.stdout.write('=' * 60)
        self.stdout.write('  RESUMEN DE CARGA')
        self.stdout.write('=' * 60)
        for nombre, modelo in [
            ('Empresas', Empresa), ('Sucursales', Sucursal),
            ('Permisos', Permiso), ('Roles', Rol), ('Usuarios', Usuario),
            ('Zonas', Zona), ('Estantes', Estante), ('Niveles', Nivel), ('Ubicaciones', Ubicacion),
            ('Caminos', Camino), ('NodoRuta', NodoRuta),
            ('Productos', Producto), ('Presentaciones', PresentacionProducto), ('Lotes', Lote), ('Inventario', Inventario),
            ('Tipos Vehículo', TipoVehiculo), ('Vehículos', Vehiculo),
        ]:
            count = modelo.objects.count()
            self.stdout.write(f'  {"✅" if count > 0 else "⚠"} {nombre}: {count}')
        self.stdout.write('')
        self.stdout.write('  🔐 Credenciales de acceso:')
        self.stdout.write('  ─────────────────────────────────')
        self.stdout.write('  Usuario           Contraseña       Rol')
        self.stdout.write('  ─────────────────────────────────')
        self.stdout.write('  gsantoyoeduardo   admin123         Superadmin')
        self.stdout.write('  gsernaque         supervisor123    Supervisor')
        self.stdout.write('  sebastianpick     operador123      Operario')
        self.stdout.write('  mathiaspick       operador123      Operario')
        self.stdout.write('  barretopicker     operador123      Operario')
        self.stdout.write('  ─────────────────────────────────')
