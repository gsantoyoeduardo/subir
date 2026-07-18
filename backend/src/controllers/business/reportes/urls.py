from django.urls import path
from apps.reportes import views

urlpatterns = [
    path('reportes/ordenes/', views.ReporteOrdenesView.as_view(), name='reporte-ordenes'),
    path('reportes/incidencias/', views.ReporteIncidenciasView.as_view(), name='reporte-incidencias'),
    path('reportes/productividad/', views.ReporteProductividadView.as_view(), name='reporte-productividad'),
    path('reportes/inventario/', views.ReporteInventarioView.as_view(), name='reporte-inventario'),
    path('reportes/transferencias/', views.ReporteTransferenciasView.as_view(), name='reporte-transferencias'),
    path('reportes/actividad-usuarios/', views.ReporteActividadUsuariosView.as_view(), name='reporte-actividad-usuarios'),
]
