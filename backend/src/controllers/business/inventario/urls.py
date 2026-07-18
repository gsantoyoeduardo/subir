from django.urls import path, include
from rest_framework.routers import DefaultRouter
from src.controllers.business.inventario.views import CategoriaViewSet, ProductoViewSet, LoteViewSet, InventarioViewSet, KardexViewSet, PresentacionProductoViewSet

router = DefaultRouter()
router.register(r'categorias', CategoriaViewSet)
router.register(r'productos', ProductoViewSet)
router.register(r'lotes', LoteViewSet)
router.register(r'inventarios', InventarioViewSet)
router.register(r'kardex', KardexViewSet)
router.register(r'presentaciones', PresentacionProductoViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
