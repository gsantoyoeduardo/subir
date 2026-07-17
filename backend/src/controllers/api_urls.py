from django.urls import path, include
from src.controllers.tenant.inventario.urls import urlpatterns as inventario_urls
from src.controllers.tenant.picking.urls import urlpatterns as picking_urls
from src.controllers.tenant.layout.urls import urlpatterns as layout_urls
from src.controllers.tenant.transferencia.urls import urlpatterns as transferencia_urls
from src.controllers.seguridad.urls import urlpatterns as seguridad_urls
from src.controllers.tenant.dashboard.urls import urlpatterns as dashboard_urls
from src.controllers.tenant.empresa.urls import urlpatterns as empresa_urls

urlpatterns = [
    path('', include(inventario_urls)),
    path('', include(picking_urls)),
    path('', include(layout_urls)),
    path('', include(transferencia_urls)),
    path('', include(seguridad_urls)),
    path('', include(dashboard_urls)),
    path('', include(empresa_urls)),
]
