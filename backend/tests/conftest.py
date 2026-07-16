import uuid
import pytest
from django.test import override_settings
from rest_framework.test import APIClient

from src.infrastructure.models.seguridad_model import Usuario
from src.infrastructure.models.empresa_model import Empresa


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def empresa():
    empresa, _ = Empresa.objects.get_or_create(
        ruc='20123456789',
        defaults={
            'razonsocial': 'Test S.A.C.',
            'nombrecomercial': 'Test',
            'correo': 'test@test.pe',
        },
    )
    return empresa


@pytest.fixture
def admin_user(db, empresa):
    user, _ = Usuario.objects.get_or_create(
        usuario='admin',
        defaults={
            'correo': 'admin@sipro.com',
            'nombres': 'Admin',
            'apellidos': 'Sistema',
            'idempresa': empresa,
            'tipo_usuario': 'admin_empresa',
            'is_staff': True,
            'is_superuser': True,
        },
    )
    user.set_password('admin1234')
    user.save(update_fields=['password'])
    return user


@pytest.fixture
def operador(db, empresa):
    user, _ = Usuario.objects.get_or_create(
        usuario='operario_test',
        defaults={
            'correo': 'operario@test.pe',
            'nombres': 'Operario',
            'apellidos': 'Test',
            'idempresa': empresa,
            'tipo_usuario': 'operador',
        },
    )
    user.set_password('test1234')
    user.save(update_fields=['password'])
    return user


@pytest.fixture
def auth_headers(api_client, admin_user):
    response = api_client.post('/auth/login/', {
        'usuario': 'admin',
        'password': 'admin1234',
    }, format='json')
    token = response.data['access']
    return {'HTTP_AUTHORIZATION': f'Bearer {token}'}
