"""Servicios de autenticación, autorización y gestión de usuarios/roles.

Implementa la lógica de negocio para:
- **Autenticación**: login, logout, cambio de contraseña.
- **Sesiones JWT**: creación, registro de sesión en base de datos y blacklist.
- **CRUD de usuarios y roles**: con asignación de permisos.
"""

import uuid
from django.contrib.auth import authenticate
from django.utils import timezone
from rest_framework_simplejwt.tokens import RefreshToken
from src.infrastructure.repositories.seguridad_repo import (
    UsuarioRepository, RolRepository, PermisoRepository, SesionRepository
)
from src.infrastructure.serializers.seguridad_serializer import UsuarioSerializer

usuario_repo = UsuarioRepository()
rol_repo = RolRepository()
permiso_repo = PermisoRepository()
sesion_repo = SesionRepository()


class AuthService:
    """Servicio principal de autenticación y manejo de sesiones."""

    @staticmethod
    def login(usuario: str, password: str, ip: str, user_agent: str):
        """Autentica a un usuario y genera tokens JWT.

        Pasos:
        1. Autentica credenciales con Django Auth.
        2. Genera un par access/refresh JWT.
        3. Detecta el navegador desde el User-Agent.
        4. Registra la sesión activa en la base de datos.
        5. Actualiza ``ultimologin`` del usuario.

        Returns:
            dict: Datos del usuario, access token y refresh token.
        """
        user = authenticate(usuario=usuario, password=password)
        if not user or not user.estado:
            return {'error': 'Credenciales inválidas'}

        refresh = RefreshToken.for_user(user)
        access_token = str(refresh.access_token)
        refresh_token = str(refresh)

        dispositivo = user_agent[:255] if user_agent else None
        navegador = 'Desconocido'
        if 'Chrome' in user_agent:
            navegador = 'Chrome'
        elif 'Firefox' in user_agent:
            navegador = 'Firefox'
        elif 'Safari' in user_agent:
            navegador = 'Safari'
        elif 'Edge' in user_agent:
            navegador = 'Edge'

        sesion_repo.create({
            'idusuario': user,
            'tokenjwt': access_token,
            'refreshtoken': refresh_token,
            'ip': ip,
            'dispositivo': dispositivo,
            'navegador': navegador,
            'activa': True,
        })

        user.ultimologin = timezone.now()
        user.save(update_fields=['ultimologin'])

        return {
            'user': UsuarioSerializer(user).data,
            'access': access_token,
            'refresh': refresh_token,
        }

    @staticmethod
    def logout(refresh_token: str, user):
        """Cierra la sesión del usuario: blacklist del JWT y marca sesión como inactiva.

        Args:
            refresh_token: Token de refresco a invalidar.
            user: Instancia del usuario.

        Returns:
            dict: Mensaje de confirmación.
        """
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
        except Exception:
            pass

        from src.infrastructure.models.seguridad_model import SesionUsuario
        SesionUsuario.objects.filter(
            idusuario=user,
            activa=True,
            refreshtoken=refresh_token,
        ).update(activa=False, fechafin=timezone.now())

        return {'mensaje': 'Sesión cerrada exitosamente'}

    @staticmethod
    def change_password(user, old_password: str, new_password: str):
        """Cambia la contraseña de un usuario validando la actual.

        Args:
            user: Instancia del usuario.
            old_password: Contraseña actual para verificación.
            new_password: Nueva contraseña.

        Returns:
            dict: Mensaje de éxito o error si la actual es incorrecta.
        """
        if not user.check_password(old_password):
            return {'error': 'Contraseña actual incorrecta'}
        user.set_password(new_password)
        user.save()
        return {'mensaje': 'Contraseña actualizada exitosamente'}


class UsuarioService:
    """Servicio CRUD y de gestión de roles/permisos para usuarios."""

    @staticmethod
    def listar():
        """Lista todos los usuarios."""
        return usuario_repo.get_all()

    @staticmethod
    def obtener(idusuario: uuid.UUID):
        """Obtiene un usuario por su ID."""
        return usuario_repo.get_by_id(idusuario)

    @staticmethod
    def crear(data: dict):
        """Crea un nuevo usuario (con password hasheado)."""
        return usuario_repo.create(data)

    @staticmethod
    def actualizar(idusuario: uuid.UUID, data: dict):
        """Actualiza los datos de un usuario (permite cambiar password)."""
        return usuario_repo.update(idusuario, data)

    @staticmethod
    def eliminar(idusuario: uuid.UUID):
        """Elimina un usuario."""
        return usuario_repo.delete(idusuario)

    @staticmethod
    def toggle_estado(idusuario: uuid.UUID):
        """Alterna el estado activo/inactivo del usuario."""
        return usuario_repo.toggle_estado(idusuario)

    @staticmethod
    def reset_password(idusuario: uuid.UUID, new_password: str):
        """Resetea la contraseña de un usuario sin validar la anterior."""
        usuario_repo.reset_password(idusuario, new_password)

    @staticmethod
    def get_permisos(idusuario: uuid.UUID):
        """Retorna todos los permisos que tiene un usuario a través de sus roles."""
        return usuario_repo.get_permisos(idusuario)

    @staticmethod
    def asignar_roles(idusuario: uuid.UUID, roles_ids: list):
        """Reemplaza los roles de un usuario (borra y crea)."""
        usuario_repo.asignar_roles(idusuario, roles_ids)


class RolService:
    """Servicio CRUD y de asignación de permisos para roles."""

    @staticmethod
    def listar():
        """Lista todos los roles."""
        return rol_repo.get_all()

    @staticmethod
    def obtener(idrol: uuid.UUID):
        """Obtiene un rol por su ID."""
        return rol_repo.get_by_id(idrol)

    @staticmethod
    def crear(data: dict):
        """Crea un nuevo rol."""
        return rol_repo.create(data)

    @staticmethod
    def actualizar(idrol: uuid.UUID, data: dict):
        """Actualiza los campos de un rol existente."""
        return rol_repo.update(idrol, data)

    @staticmethod
    def eliminar(idrol: uuid.UUID):
        """Elimina un rol."""
        return rol_repo.delete(idrol)

    @staticmethod
    def toggle_estado(idrol: uuid.UUID):
        """Alterna el estado activo/inactivo del rol."""
        return rol_repo.toggle_estado(idrol)

    @staticmethod
    def get_permisos(idrol: uuid.UUID):
        """Retorna los permisos asignados a un rol."""
        return rol_repo.get_permisos(idrol)

    @staticmethod
    def asignar_permisos(idrol: uuid.UUID, permisos_ids: list):
        """Reemplaza los permisos de un rol (borra y crea)."""
        rol_repo.asignar_permisos(idrol, permisos_ids)

    @staticmethod
    def remove_permiso(idrol: uuid.UUID, idpermiso: uuid.UUID):
        """Elimina un permiso específico de un rol."""
        return rol_repo.remove_permiso(idrol, idpermiso)
