from django.urls import path, include
from src.controllers.business.inventario.urls import urlpatterns as inventario_urls
from src.controllers.business.picking.urls import urlpatterns as picking_urls
from src.controllers.business.layout.urls import urlpatterns as layout_urls
from src.controllers.business.transferencia.urls import urlpatterns as transferencia_urls
from src.controllers.seguridad.urls import urlpatterns as seguridad_urls
from src.controllers.business.dashboard.urls import urlpatterns as dashboard_urls
from src.controllers.business.empresa.urls import urlpatterns as empresa_urls
from src.controllers.business.reportes.urls import urlpatterns as reportes_urls

urlpatterns = [
    path('', include(inventario_urls)),
    path('', include(picking_urls)),
    path('', include(layout_urls)),
    path('', include(transferencia_urls)),
    path('', include(seguridad_urls)),
    path('', include(dashboard_urls)),
    path('', include(empresa_urls)),
    path('', include(reportes_urls)),
]
