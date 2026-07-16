import pytest
from rest_framework import status
from src.infrastructure.models.empresa_model import Empresa


class TestEmpresa:
    def test_list_empresas(self, api_client, auth_headers, empresa):
        response = api_client.get('/api/empresas/', **auth_headers)
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) >= 1

    def test_get_empresa_detail(self, api_client, auth_headers, empresa):
        response = api_client.get(f'/api/empresas/{empresa.idempresa}/', **auth_headers)
        assert response.status_code == status.HTTP_200_OK
        assert response.data['razonsocial'] == 'Test S.A.C.'
