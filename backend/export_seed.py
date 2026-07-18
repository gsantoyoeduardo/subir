import json
from src.infrastructure.models.empresa_model import Sucursal
from src.infrastructure.models.layout_model import Zona, Estante, Nivel, Ubicacion, NodoRuta, AristaRuta, Camino

suc = Sucursal.objects.filter(codigo='SUC-002').first()
if not suc:
    print('ERROR')
    exit()

print('# ===== SUCURSAL SUC-002 =====')
print(f'        suc002, _ = Sucursal.objects.get_or_create(idempresa=empresa, codigo="SUC-002", defaults={{')
print(f'            "nombre": "{suc.nombre}", "direccion": "{suc.direccion or ""}"')
print(f'        }})')
print()
print(f'        # ===== ZONAS ({Zona.objects.filter(idsucursal=suc).count()} raiz + {Zona.objects.filter(idpadre__idsucursal=suc).count()} hijas) =====')

for z in Zona.objects.filter(idsucursal=suc):
    perm = z.perimetro or {}
    pts = perm.get('puntos', [])
    puertas = perm.get('puertas', [])
    perm_str = json.dumps({'puntos': pts, 'color': perm.get('color', '#3b82f6'), 'grosor': perm.get('grosor', 2), 'puertas': puertas} if puertas else {'puntos': pts, 'color': perm.get('color', '#3b82f6'), 'grosor': perm.get('grosor', 2)})
    color = z.color or '#3b82f6'
    print(f'        z_{z.codigo}, _ = Zona.objects.get_or_create(idsucursal=suc002, codigo="{z.codigo}", defaults={{')
    print(f'            "nombre": "{z.nombre}", "tipo": "{z.tipo}", "x": {z.x}, "y": {z.y}, "ancho": {z.ancho}, "alto": {z.alto},')
    print(f'            "color": "{color}", "perimetro": {perm_str}')
    alm = f', "idalmacen_id": "{z.idalmacen_id}"' if z.idalmacen_id else ''
    print(f'            {alm}')
    print(f'        }})')
    print()

for z in Zona.objects.filter(idpadre__idsucursal=suc):
    parent = z.idpadre
    perm = z.perimetro or {}
    pts = perm.get('puntos', [])
    puertas = perm.get('puertas', [])
    perm_str = json.dumps({'puntos': pts, 'color': perm.get('color', '#3b82f6'), 'grosor': perm.get('grosor', 2), 'puertas': puertas} if puertas else {'puntos': pts, 'color': perm.get('color', '#3b82f6'), 'grosor': perm.get('grosor', 2)})
    color = z.color or '#3b82f6'
    print(f'        z_{z.codigo}, _ = Zona.objects.get_or_create(idpadre=z_{parent.codigo}, codigo="{z.codigo}", defaults={{')
    print(f'            "nombre": "{z.nombre}", "tipo": "{z.tipo}", "x": {z.x}, "y": {z.y}, "ancho": {z.ancho}, "alto": {z.alto},')
    print(f'            "color": "{color}", "perimetro": {perm_str}')
    alm = f', "idalmacen_id": "{z.idalmacen_id}"' if z.idalmacen_id else ''
    print(f'            {alm}')
    print(f'        }})')
    print()

# Estantes
all_zonas = list(Zona.objects.filter(idsucursal=suc)) + list(Zona.objects.filter(idpadre__idsucursal=suc))
zona_ids = [z.idzona for z in all_zonas]
estantes = Estante.objects.filter(idzona_id__in=zona_ids)

print(f'        # ===== ESTANTES ({estantes.count()}) =====')
for e in estantes:
    zona = e.idzona
    perm = e.perimetro or {}
    pts = perm.get('puntos', [])
    perm_str = json.dumps({'puntos': pts, 'color': perm.get('color', '#22c55e'), 'grosor': perm.get('grosor', 2)})
    print(f'        e_{e.codigo}, _ = Estante.objects.get_or_create(idzona=z_{zona.codigo}, codigo="{e.codigo}", defaults={{')
    print(f'            "nombre": "{e.nombre}", "x": {e.x}, "y": {e.y}, "ancho": {e.ancho}, "alto": {e.alto},')
    prof = e.profundidad if e.profundidad else 20
    print(f'            "profundidad": {prof}, "lado": "{e.lado}", "cantidadniveles": {e.cantidadniveles},')
    print(f'            "perimetro": {perm_str}')
    print(f'        }})')
    print()

# Niveles y Ubicaciones
print(f'        # ===== NIVELES Y UBICACIONES =====')
for e in estantes:
    niveles = Nivel.objects.filter(idestante=e).order_by('numero')
    for n in niveles:
        ubs = Ubicacion.objects.filter(idnivel=n)
        print(f'        n_{e.codigo}_{n.numero}, _ = Nivel.objects.get_or_create(idestante=e_{e.codigo}, numero={n.numero}, defaults={{')
        print(f'            "nombre": "{n.nombre}", "altura": {n.altura}')
        print(f'        }})')
        for u in ubs:
            print(f'        Ubicacion.objects.get_or_create(idnivel=n_{e.codigo}_{n.numero}, codigo="{u.codigo}", defaults={{')
            print(f'            "capacidadpeso": {u.capacidadpeso}, "capacidadvolumen": {u.capacidadvolumen},')
            print(f'            "x": {u.x}, "y": {u.y}, "estado_ubicacion": "{u.estado_ubicacion}"')
            print(f'        }})')
        print()

# Caminos
caminos = Camino.objects.filter(idsucursal=suc)
print(f'        # ===== CAMINOS ({caminos.count()}) =====')
for c in caminos:
    pts = json.dumps(c.puntos)
    print(f'        Camino.objects.get_or_create(idsucursal=suc002, defaults={{')
    print(f'            "puntos": {pts}, "grosor": {c.grosor}, "color": "{c.color}"')
    print(f'        }})')
    print()
