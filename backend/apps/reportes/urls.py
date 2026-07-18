from django.urls import path
from . import views

urlpatterns = [
    path('ordenes/', views.ReporteOrdenesView.as_view(), name='reporte-ordenes'),
    path('incidencias/', views.ReporteIncidenciasView.as_view(), name='reporte-incidencias'),
    path('productividad/', views.ReporteProductividadView.as_view(), name='reporte-productividad'),
    path('inventario/', views.ReporteInventarioView.as_view(), name='reporte-inventario'),
    path('transferencias/', views.ReporteTransferenciasView.as_view(), name='reporte-transferencias'),
    path('actividad-usuarios/', views.ReporteActividadUsuariosView.as_view(), name='reporte-actividad-usuarios'),
]
