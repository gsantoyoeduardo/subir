# Nuevas Historias de Usuario - Componente Multi-Tenant

## Contenido

1. [Nuevas HUs (94-100)](#1-nuevas-hus-94-100)
2. [Modificaciones a HUs existentes](#2-modificaciones-a-hus-existentes)
3. [Kanban extendido](#3-kanban-extendido)
4. [Release Plan extendido](#4-release-plan-extendido)

---

## 1. Nuevas HUs (94-100)

| IdHU | NombreHU | Como | Quiero | Para |
|------|----------|------|-------|------|
| **HU94** | Modelo de Compañía (Tenant) | SuperAdmin | Que exista un modelo Compañía con RUC único, nombre comercial, plan suscripción (free/pro/enterprise), estado activo/inactivo, fecha de registro, límite de almacenes, límite de usuarios y dirección fiscal | Gestionar múltiples empresas inquilinas dentro de una misma instancia del sistema, cada una con su configuración y límites propios |
| **HU95** | Middleware de aislamiento lógico por tenant | Sistema | Que un middleware en Django detecte el compañía_id del usuario autenticado desde los claims del JWT y filtre automáticamente todos los querysets del request actual | Garantizar que ningún operario, supervisor o administrador pueda acceder a datos de otra compañía, manteniendo el aislamiento a nivel lógico en una base de datos compartida |
| **HU96** | Migración de modelos existentes a multi-tenant | Sistema | Que los modelos Usuario, Almacén, Producto, Stock, Orden, TareaPicking e IndicadorOperario tengan un campo compañía como ForeignKey, y que exista una migración que asigne automáticamente los registros existentes a una compañía por defecto | Adaptar toda la base de datos actual al esquema multi-tenant sin perder datos históricos y garantizando la continuidad operativa |
| **HU97** | Registro y onboarding de nueva compañía | SuperAdmin | Poder registrar una nueva compañía mediante un formulario que capture datos fiscales, seleccione el plan, cree automáticamente el primer usuario con rol administrador y envíe credenciales de acceso por correo electrónico | Incorporar nuevos inquilinos al sistema de forma rápida, estandarizada y segura, minimizando la intervención manual |
| **HU98** | Endpoints REST de gestión de compañías | SuperAdmin | Poder listar, ver detalle, editar, activar/desactivar y eliminar compañías mediante endpoints REST dedicados, con serializadores que incluyan métricas resumidas (usuarios activos, almacenes, órdenes del mes) | Administrar centralizadamente todos los inquilinos del sistema desde el panel global del superadministrador |
| **HU99** | Panel superadmin global multi-tenant | SuperAdmin | Ver un dashboard con tarjetas de todas las compañías registradas, indicadores de salud (estado, porcentaje de límite usado, facturación pendiente), gráfico de compañías activas por mes y tabla de actividad reciente de cada inquilino | Monitorear la operación completa de todos los tenants desde una vista unificada y detectar anomalías o incumplimientos de límites |
| **HU100** | Control de suscripciones y límites por compañía | SuperAdmin | Que cada compañía tenga un plan asociado con límites configurables (máximo de almacenes, usuarios activos y órdenes mensuales), que el sistema valide estos límites antes de crear nuevos recursos y que emita alertas visuales al superadmin cuando se supere el 80% de capacidad | Sostener el modelo de negocio SaaS, evitar la sobreexplotación no controlada de recursos y notificar proactivamente para acciones comerciales |

---

## 2. Modificaciones a HUs existentes

A continuación se listan las historias de usuario ya creadas que requieren modificaciones para incorporar el componente multi-tenant. Cada modificación implica agregar el campo `compañía` como ForeignKey al modelo correspondiente y ajustar la lógica de negocio, serializadores, validadores y vistas.

### 2.1. Modificaciones en modelos de datos

| HU Actual | Modificación requerida |
|-----------|----------------------|
| **HU01** - Modelo de Usuario con roles | Agregar campo `compañía` (ForeignKey a Compañía). La combinación email+compañía debe ser única. El rol superadmin no pertenece a ninguna compañía específica |
| **HU02** - Modelo de Almacén | Agregar campo `compañía` (ForeignKey a Compañía). Un almacén pertenece exclusivamente a una compañía. Validar límite máximo de almacenes según el plan |
| **HU04** - Modelo de Producto | Agregar campo `compañía` (ForeignKey a Compañía). El SKU debe ser único por compañía, no global |
| **HU05** - Modelo de Stock | Agregar campo `compañía` deducido vía relación Producto→Compañía o Almacén→Compañía. No requiere campo directo si se accede siempre a través de producto o ubicación |
| **HU06** - Modelo de Orden | Agregar campo `compañía` (ForeignKey a Compañía). Validar límite mensual de órdenes según el plan |
| **HU08** - Modelo de Tarea de Picking | Agregar campo `compañía` deducido desde la Orden asociada |
| **HU10** - Modelo de Indicador de Operario | Agregar campo `compañía` (ForeignKey a Compañía) para aislar las métricas de rendimiento por inquilino |

### 2.2. Modificaciones en autenticación y control de acceso

| HU Actual | Modificación requerida |
|-----------|----------------------|
| **HU11** - Autenticación JWT | Incluir `compañía_id` y `compañía_nombre` en los claims del token JWT. El login debe verificar que el usuario pertenezca a una compañía activa |
| **HU12** - Control de acceso por rol | Agregar clase de permiso `MismaCompania` que valide que el recurso solicitado pertenece a la misma compañía del usuario autenticado, comparando el compañía_id del JWT con el del objeto |
| **HU13** - CRUD de usuarios | Filtrar la lista de usuarios por la misma compañía del administrador autenticado. Un superadmin puede ver usuarios de todas las compañías |

### 2.3. Modificaciones en endpoints REST

| HU Actual | Modificación requerida |
|-----------|----------------------|
| **HU16** - Endpoints de productos y almacenes | Agregar filtro automático por compañía en los querysets. Un usuario de compañía A no debe ver productos ni almacenes de compañía B |
| **HU19** - Endpoints REST de stock | Filtrar stock por compañía (vía producto o ubicación). Las operaciones de ingreso/egreso/traslado deben validar pertenencia a la misma compañía |
| **HU23** - Endpoints REST de órdenes y líneas | Filtrar órdenes por compañía. Validar que las líneas agreguen productos de la misma compañía |
| **HU29** - Endpoints REST de picking (operario) | Filtrar tareas asignadas por compañía. El operario solo ve tareas de su propia compañía |
| **HU30** - Endpoints REST de picking (supervisor) | Filtrar tareas globales por compañía del supervisor autenticado |
| **HU38** - Endpoints de indicadores de productividad | Filtrar rankings y métricas por compañía. Un supervisor solo ve indicadores de los operarios de su empresa |
| **HU42** - Endpoints REST de reportes con filtros | Todos los reportes deben estar acotados por compañía. El superadmin puede consultar reportes globales o por compañía específica |

### 2.4. Modificaciones en frontend

| HU Actual | Modificación requerida |
|-----------|----------------------|
| **HU45** - Contexto de autenticación | Almacenar `compañía_id` y `compañía_nombre` en el contexto global para usarlos en filtros de vistas |
| **HU54** - Vista de Productos | Filtrar productos automáticamente por la compañía del usuario logueado. Ocultar productos de otras compañías |
| **HU55** - Vista de Stock | Filtrar stock por compañía. Mostrar el nombre de la compañía actual en el encabezado |
| **HU56** - Mapa visual del almacén | Cada compañía ve solo sus almacenes. El mapa debe cargar los datos del almacén de la compañía actual |
| **HU60** - Vista de Lista de Órdenes | Filtrar órdenes por compañía. Agregar columna de compañía solo visible para superadmin |
| **HU61** - Vista de Registrar Orden | Validar que los productos seleccionados pertenezcan a la misma compañía del usuario |
| **HU62** - Vista de Detalle de Orden | Mostrar datos de la compañía propietaria de la orden |
| **HU67** - Vista de Asignar Tarea | Filtrar órdenes y operarios por compañía |
| **HU68** - Vista de Mi Tarea Actual | El operario solo accede a tareas de su compañía |
| **HU71** - Monitoreo de tareas en progreso | Filtrar tareas activas por compañía del supervisor |
| **HU73** - Dashboard con KPIs | Todos los indicadores del dashboard deben estar acotados a la compañía del usuario. El superadmin puede cambiar de compañía mediante un selector |

---

## 3. Kanban extendido (HUs 94-100)

| IdHU | NombreHU | Tareas necesarias para alcanzar la HU |
|------|----------|--------------------------------------|
| **HU94** | Modelo de Compañía (Tenant) | * Diseñar la tabla Compañía en PostgreSQL con campos RUC, nombre, plan, estado y límites<br>* Implementar el modelo de datos en la capa backend de Django<br>* Crear y aplicar migraciones en la base de datos<br>* Desarrollar validaciones de negocio (RUC único, valores por defecto de límites según plan)<br>* Crear fixtures iniciales para compañía por defecto |
| **HU95** | Middleware de aislamiento lógico por tenant | * Desarrollar clase middleware en Django que extraiga compañía_id del JWT<br>* Implementar lógica de filtrado automático de querysets mediante `CurrentTenantMiddleware`<br>* Configurar excepciones para modelos públicos (Compañía) y rutas públicas (login, registro)<br>* Agregar tests de integración que verifiquen aislamiento entre tenants<br>* Validar rendimiento del middleware en consultas con múltiples inquilinos |
| **HU96** | Migración de modelos existentes a multi-tenant | * Agregar campo compañía como ForeignKey nullable en modelos Usuario, Almacén, Producto, Orden, TareaPicking, IndicadorOperario<br>* Crear migración de datos que asigne compañía por defecto a todos los registros existentes<br>* Volver el campo no-nullable tras la migración de datos<br>* Actualizar todos los serializadores para incluir el campo compañía en lecturas<br>* Verificar que no existan fugas de datos entre tenants tras la migración |
| **HU97** | Registro y onboarding de nueva compañía | * Desarrollar formulario de registro con campos: RUC, nombre, plan, datos del admin inicial<br>* Implementar endpoint POST /api/companias/ con serializador de registro<br>* Crear lógica de creación automática del primer usuario administrador con contraseña temporal<br>* Configurar envío de correo electrónico con credenciales de acceso<br>* Desarrollar pruebas de registro exitoso y validación de datos obligatorios |
| **HU98** | Endpoints REST de gestión de compañías | * Implementar CRUD completo para el modelo Compañía (GET, POST, PUT, PATCH, DELETE)<br>* Desarrollar serializadores con métricas embebidas (usuarios activos, almacenes, órdenes del mes)<br>* Configurar permisos de acceso exclusivo para rol SuperAdmin<br>* Implementar filtros por estado, plan y rango de fechas de registro<br>* Agregar paginación y búsqueda por nombre o RUC |
| **HU99** | Panel superadmin global multi-tenant | * Diseñar layout del dashboard superadmin con sidebar específico<br>* Desarrollar tarjetas de resumen por compañía con estado, límites y progreso<br>* Implementar gráfico de barras (Recharts) de compañías registradas por mes<br>* Crear tabla de actividad reciente con últimos movimientos de cada tenant<br>* Conectar la vista con los endpoints de gestión de compañías (HU98) |
| **HU100** | Control de suscripciones y límites por compañía | * Implementar servicio de validación de límites que verifique almacenes, usuarios y órdenes antes de crear recursos<br>* Desarrollar lógica de alerta al alcanzar el 80% de capacidad en cualquier límite<br>* Configurar notificaciones visuales en el panel superadmin y por correo electrónico<br>* Crear pruebas de validación de límites para cada tipo de recurso<br>* Documentar los planes disponibles con sus límites asociados |

---

## 4. Release Plan extendido

Las HUs 94-100 y las modificaciones a HUs existentes se incorporan en el Release Plan de la siguiente manera:

### Estrategia de integración

- **Sprint 4**: Se incorpora HU94 (Modelo Compañía) y HU96 (Migración multi-tenant) de forma paralela a las HUs existentes, ya que los modelos de datos deben estar listos antes de que cualquier endpoint filtre por compañía
- **Sprint 5**: Se agregan HU95 (Middleware), HU97 (Registro) y HU98 (Endpoints REST de compañías), junto con las modificaciones a HU01, HU11, HU12 (autenticación y usuarios)
- **Sprint 6**: Se implementan las modificaciones a HUs de backend (HU16, HU19, HU23, HU29, HU30, HU38, HU42)
- **Sprint 7**: Se implementan HU99 (Panel superadmin), HU100 (Suscripciones y límites) y las modificaciones a HUs de frontend (HU45, HU54-56, HU60-62, HU67-71, HU73)

### Matriz de Release Plan extendida

| Product Backlog Priorizado | Sprint 1 | Sprint 2 | Sprint 3 | Sprint 4 | Sprint 5 | Sprint 6 | Sprint 7 |
|---|---|---|---|---|---|---|---|
| HU01 a HU10 (modelos base) | X | | | | | | |
| HU11 a HU13 (auth + roles) | | X | | | | | |
| HU14 a HU19 (inventario backend) | | X | X | | | | |
| HU20 a HU25 (órdenes backend) | | | X | X | | | |
| HU26 a HU30 (picking backend) | | | | X | X | | |
| HU31 a HU36 (optimización rutas) | | | | X | X | | |
| HU37 a HU39 (productividad backend) | | | | | X | X | |
| HU40 a HU43 (reportes backend) | | | | | | X | X |
| HU44 a HU51 (frontend base) | | | | X | X | | |
| HU52 a HU57 (frontend inventario) | | | | | X | X | |
| HU58 a HU63 (frontend órdenes) | | | | | | X | X |
| HU64 a HU72 (frontend picking) | | | | | | X | X |
| HU73 a HU78 (frontend dashboard) | | | | | | | X |
| HU79 a HU93 (pruebas, docs, CI) | | | | | | | X |
| **HU94 - Modelo Compañía** | | | | X | | | |
| **HU95 - Middleware tenant** | | | | | X | | |
| **HU96 - Migración multi-tenant** | | | | X | | | |
| **HU97 - Registro compañía** | | | | | X | | |
| **HU98 - Endpoints compañías** | | | | | X | | |
| **HU99 - Panel superadmin** | | | | | | | X |
| **HU100 - Suscripciones y límites** | | | | | | | X |
| **Modificaciones HU01, HU11, HU12** | | | | | X | | |
| **Modificaciones HU16, HU19** | | | | | | X | |
| **Modificaciones HU23, HU29, HU30** | | | | | | X | |
| **Modificaciones HU38, HU42** | | | | | | X | |
| **Modificaciones HU45 + frontend inventario** | | | | | | | X |
| **Modificaciones HU60-62 + HU67-71** | | | | | | | X |
| **Modificaciones HU73** | | | | | | | X |

### Leyenda de colores por tipo de historia

- `X` = Historia planificada para el Sprint indicado
- Las filas existentes (HU01 a HU93) mantienen su distribución original
- Las filas nuevas (HU94-100) y modificaciones se insertan en los sprints donde aplican
- El Sprint 4 es el punto de inflexión donde comienza a introducirse el componente multi-tenant
