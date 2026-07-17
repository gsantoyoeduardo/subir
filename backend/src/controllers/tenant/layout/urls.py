from django.urls import path, include
from rest_framework.routers import DefaultRouter
from src.controllers.tenant.layout.views import (
    TipoZonaViewSet,
    ZonaViewSet, EstanteViewSet,
    NivelViewSet, UbicacionViewSet,
    NodoViewSet, ConexionViewSet,
    NodoRutaViewSet, AristaRutaViewSet,
)

router = DefaultRouter()
router.register(r'tipos-zona', TipoZonaViewSet)
router.register(r'zonas', ZonaViewSet)
router.register(r'estantes', EstanteViewSet)
router.register(r'niveles', NivelViewSet)
router.register(r'ubicaciones', UbicacionViewSet)
router.register(r'nodos', NodoViewSet)
router.register(r'conexiones', ConexionViewSet)
router.register(r'nodos-ruta', NodoRutaViewSet)
router.register(r'aristas-ruta', AristaRutaViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
