import pytest
from rest_framework import status


class TestAuth:
    def test_login_success(self, api_client, admin_user):
        response = api_client.post('/auth/login/', {
            'usuario': 'admin',
            'password': 'admin1234',
        }, format='json')
        assert response.status_code == status.HTTP_200_OK
        assert 'access' in response.data
        assert 'refresh' in response.data
        assert 'user' in response.data

    def test_login_wrong_password(self, api_client):
        response = api_client.post('/auth/login/', {
            'usuario': 'admin',
            'password': 'wrong',
        }, format='json')
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_login_missing_fields(self, api_client):
        response = api_client.post('/auth/login/', {
            'usuario': 'admin',
        }, format='json')
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_logout(self, api_client, auth_headers):
        from rest_framework_simplejwt.tokens import RefreshToken
        from src.infrastructure.models.seguridad_model import Usuario
        admin = Usuario.objects.get(usuario='admin')
        refresh = RefreshToken.for_user(admin)
        response = api_client.post('/auth/logout/', {
            'refresh': str(refresh),
        }, format='json', **auth_headers)
        assert response.status_code == status.HTTP_200_OK


class TestAuthRefresh:
    def test_token_refresh(self, api_client, admin_user):
        from rest_framework_simplejwt.tokens import RefreshToken
        refresh = RefreshToken.for_user(admin_user)
        response = api_client.post('/auth/refresh/', {
            'refresh': str(refresh),
        }, format='json')
        assert response.status_code == status.HTTP_200_OK
        assert 'access' in response.data


class TestUnauthenticatedAccess:
    def test_auth_me_requires_auth(self, api_client):
        response = api_client.get('/auth/me/')
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_api_requires_auth(self, api_client):
        response = api_client.get('/api/usuarios/')
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
