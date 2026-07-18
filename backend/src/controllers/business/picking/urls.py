from django.urls import path, include
from rest_framework.routers import DefaultRouter
from src.controllers.business.picking.views import (
    OrdenPickingViewSet, DetallePickingViewSet, IncidenciaViewSet,
    TipoVehiculoViewSet, VehiculoViewSet, JornadaOperarioViewSet,
)

router = DefaultRouter()
router.register(r'ordenes-picking', OrdenPickingViewSet)
router.register(r'detalles-picking', DetallePickingViewSet)
router.register(r'incidencias', IncidenciaViewSet)
router.register(r'tipos-vehiculo', TipoVehiculoViewSet)
router.register(r'vehiculos', VehiculoViewSet)
router.register(r'jornadas', JornadaOperarioViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
