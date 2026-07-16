from django.urls import path, include
from rest_framework.routers import DefaultRouter
from src.controllers.tenant.layout.views import (
    ZonaViewSet, EstanteViewSet,
    NivelViewSet, UbicacionViewSet,
    NodoViewSet, ConexionViewSet,
)

router = DefaultRouter()
router.register(r'zonas', ZonaViewSet)
router.register(r'estantes', EstanteViewSet)
router.register(r'niveles', NivelViewSet)
router.register(r'ubicaciones', UbicacionViewSet)
router.register(r'nodos', NodoViewSet)
router.register(r'conexiones', ConexionViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
