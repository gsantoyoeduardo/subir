from django.db.models import Sum
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from src.infrastructure.models.inventario_model import Categoria, Producto, Lote, Inventario, Kardex, PresentacionProducto
from src.infrastructure.serializers.inventario_serializer import (
    CategoriaSerializer,
    ProductoSerializer, ProductoListSerializer,
    LoteSerializer, InventarioSerializer, KardexSerializer,
    PresentacionProductoSerializer,
)
from src.application.inventario.picking_service import PickingService


class CategoriaViewSet(viewsets.ModelViewSet):
    queryset = Categoria.objects.all()
    serializer_class = CategoriaSerializer

    def get_queryset(self):
        qs = Categoria.objects.all()
        raiz = self.request.query_params.get('raiz')
        if raiz == 'true':
            qs = qs.filter(idcategoriapadre__isnull=True)
        return qs

    @action(detail=True, methods=['patch'], url_path='estado')
    def toggle_estado(self, request, pk=None):
        obj = self.get_object()
        obj.estado = request.data.get('estado', not obj.estado)
        obj.save(update_fields=['estado'])
        return Response({'estado': obj.estado})

    @action(detail=True, methods=['get'], url_path='subcategorias')
    def subcategorias(self, request, pk=None):
        sub = Categoria.objects.filter(idcategoriapadre_id=pk)
        return Response(CategoriaSerializer(sub, many=True).data)

    @action(detail=True, methods=['get'], url_path='productos')
    def productos(self, request, pk=None):
        productos = Producto.objects.filter(idcategoria_id=pk)
        return Response(ProductoListSerializer(productos, many=True).data)


class ProductoViewSet(viewsets.ModelViewSet):
    queryset = Producto.objects.select_related('idcategoria').all()
    serializer_class = ProductoSerializer

    def get_serializer_class(self):
        if self.action == 'list':
            return ProductoListSerializer
        return ProductoSerializer

    def get_queryset(self):
        qs = Producto.objects.select_related('idcategoria')
        idcategoria = self.request.query_params.get('idcategoria')
        if idcategoria:
            qs = qs.filter(idcategoria_id=idcategoria)
        search = self.request.query_params.get('search')
        if search:
            qs = qs.filter(nombre__icontains=search) | qs.filter(codigo__icontains=search)
        return qs

    @action(detail=True, methods=['patch'], url_path='estado')
    def toggle_estado(self, request, pk=None):
        obj = self.get_object()
        obj.estado = request.data.get('estado', not obj.estado)
        obj.save(update_fields=['estado'])
        return Response({'estado': obj.estado})

    @action(detail=True, methods=['get'], url_path='lotes')
    def lotes(self, request, pk=None):
        lotes = Lote.objects.filter(idproducto_id=pk)
        return Response(LoteSerializer(lotes, many=True).data)

    @action(detail=True, methods=['get'], url_path='inventario')
    def inventario(self, request, pk=None):
        inv = Inventario.objects.filter(idproducto_id=pk, cantidad__gt=0)
        return Response(InventarioSerializer(inv, many=True).data)

    @action(detail=True, methods=['get'], url_path='kardex')
    def kardex(self, request, pk=None):
        kdx = Kardex.objects.filter(idproducto_id=pk).order_by('-fecha_movimiento')
        return Response(KardexSerializer(kdx, many=True).data)

    @action(detail=True, methods=['get'], url_path='stock-por-almacen')
    def stock_por_almacen(self, request, pk=None):
        from src.infrastructure.models.empresa_model import Almacen
        inventarios = Inventario.objects.filter(
            idproducto_id=pk, cantidad__gt=0, estado=True
        ).values(
            'idubicacion__idnivel__idestante__idzona__idalmacen'
        ).annotate(
            total=Sum('cantidad')
        )
        result = []
        for item in inventarios:
            idalmacen = item['idubicacion__idnivel__idestante__idzona__idalmacen']
            if not idalmacen:
                continue
            try:
                almacen = Almacen.objects.select_related('idsucursal').get(idalmacen=idalmacen)
                result.append({
                    'idalmacen': str(idalmacen),
                    'almacen_nombre': almacen.nombre,
                    'sucursal_nombre': almacen.idsucursal.nombre,
                    'cantidad': float(item['total']),
                })
            except Almacen.DoesNotExist:
                continue
        return Response(result)


class LoteViewSet(viewsets.ModelViewSet):
    queryset = Lote.objects.select_related('idproducto__idcategoria').all()
    serializer_class = LoteSerializer

    def get_queryset(self):
        qs = Lote.objects.select_related('idproducto__idcategoria')
        idproducto = self.request.query_params.get('idproducto')
        if idproducto:
            qs = qs.filter(idproducto_id=idproducto)
        return qs

    @action(detail=True, methods=['patch'], url_path='estado')
    def toggle_estado(self, request, pk=None):
        obj = self.get_object()
        obj.estado = request.data.get('estado', not obj.estado)
        obj.save(update_fields=['estado'])
        return Response({'estado': obj.estado})


class InventarioViewSet(viewsets.ModelViewSet):
    queryset = Inventario.objects.select_related('idproducto__idcategoria', 'idubicacion__idnivel__idestante__idzona__idalmacen__idsucursal').all()
    serializer_class = InventarioSerializer

    def get_queryset(self):
        qs = Inventario.objects.select_related('idproducto__idcategoria', 'idubicacion__idnivel__idestante__idzona__idalmacen__idsucursal')
        idproducto = self.request.query_params.get('idproducto')
        if idproducto:
            qs = qs.filter(idproducto_id=idproducto)
        idubicacion = self.request.query_params.get('idubicacion')
        if idubicacion:
            qs = qs.filter(idubicacion_id=idubicacion)
        idalmacen = self.request.query_params.get('idalmacen')
        if idalmacen:
            qs = qs.filter(idubicacion__idnivel__idestante__idzona__idalmacen_id=idalmacen)
        return qs

    @action(detail=True, methods=['patch'], url_path='estado')
    def toggle_estado(self, request, pk=None):
        obj = self.get_object()
        obj.estado = request.data.get('estado', not obj.estado)
        obj.save(update_fields=['estado'])
        return Response({'estado': obj.estado})

    @action(detail=False, methods=['get'], url_path='picking')
    def picking(self, request):
        producto_id = request.query_params.get('producto')
        cantidad = request.query_params.get('cantidad')
        estrategia = request.query_params.get('estrategia', 'fefo')

        if not producto_id or not cantidad:
            return Response(
                {'error': 'producto y cantidad son obligatorios'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            cantidad_decimal = float(cantidad)
        except (ValueError, TypeError):
            return Response({'error': 'cantidad debe ser un número'}, status=status.HTTP_400_BAD_REQUEST)

        result = PickingService.calcular(producto_id, cantidad_decimal, estrategia)

        if 'error' in result:
            return Response(result, status=status.HTTP_404_NOT_FOUND)

        return Response(result)


class KardexViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Kardex.objects.select_related('idproducto__idcategoria').order_by('-fecha_movimiento')
    serializer_class = KardexSerializer

    def get_queryset(self):
        qs = Kardex.objects.select_related('idproducto__idcategoria').order_by('-fecha_movimiento')
        idproducto = self.request.query_params.get('idproducto')
        if idproducto:
            qs = qs.filter(idproducto_id=idproducto)
        tipo = self.request.query_params.get('tipo')
        if tipo:
            qs = qs.filter(tipo_movimiento=tipo)
        return qs


class PresentacionProductoViewSet(viewsets.ModelViewSet):
    queryset = PresentacionProducto.objects.all()
    serializer_class = PresentacionProductoSerializer
    pagination_class = None

    def get_queryset(self):
        qs = PresentacionProducto.objects.select_related('idproducto')
        idproducto = self.request.query_params.get('idproducto')
        if idproducto:
            qs = qs.filter(idproducto_id=idproducto)
        return qs

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.tipo == 'unidad':
            return Response(
                {'error': 'No se puede eliminar la presentación tipo "unidad".'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().destroy(request, *args, **kwargs)
