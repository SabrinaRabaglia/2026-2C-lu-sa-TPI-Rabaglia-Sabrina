# 🎟️ AI Ticket It — Plataforma Full-Stack de Gestión de Eventos y Venta de Entradas

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?style=flat-square&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.3-000000?style=flat-square&logo=express&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?style=flat-square&logo=react&logoColor=black)
![Expo](https://img.shields.io/badge/Expo-SDK_58-000020?style=flat-square&logo=expo&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-5-FF4154?style=flat-square&logo=reactquery&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-4-3E67B1?style=flat-square&logo=zod&logoColor=white)
![Swagger](https://img.shields.io/badge/OpenAPI-3.0-85EA2D?style=flat-square&logo=swagger&logoColor=black)
![Tests](https://img.shields.io/badge/Tests-53_passing-2EA44F?style=flat-square)
![Lighthouse](https://img.shields.io/badge/Lighthouse_A11y_%26_BP-100%2F100-0CCE6B?style=flat-square&logo=lighthouse&logoColor=white)

**AI Ticket It** es una aplicación full-stack multiplataforma (**Mobile & Web**) diseñada para conectar a **organizadores de espectáculos** con **compradores de entradas** a través de un flujo completo: publicación de eventos con múltiples categorías de tickets, control de cupo en tiempo real, seguimiento del ciclo de vida de compras, mensajería integrada con notificaciones, cancelaciones con reintegro automático de stock y sistema de reseñas y reputación.

> Desarrollado originalmente como **Trabajo Práctico Integrador de Desarrollo de Software (UTN.BA)**, priorizando arquitectura limpia por capas, modelado de dominio rico, validaciones estrictas extremo a extremo, accesibilidad y cobertura de pruebas automatizadas.

---

## ✨ Aspectos Técnicos Destacados

- **Arquitectura en Capas + Modelo de Dominio Rico (Backend):** separación estricta entre rutas, middlewares de validación, controladores delgados, servicios de aplicación, entidades con lógica de negocio encapsulada y repositorios desacoplados.
- **Validación Doble con Zod + Manejo Semántico de Errores:** validación en cliente (`react-hook-form` + `zod`) y en servidor (`validateBody`), con un `errorHandler` centralizado que traduce excepciones tipadas de dominio y servicio a códigos HTTP precisos (`400`, `401`, `403`, `404`, `409`, `422`).
- **Experiencia Multi-Rol con Sesión Persistente:** una única entidad `Usuario` puede operar como **Comprador** u **Organizador**, con hidratación en `AsyncStorage`, invalidación segura ante reinicios del servidor y protección de rutas en Expo Router.
- **Estado de Servidor Reactivo:** uso de `@tanstack/react-query` con **actualizaciones optimistas y rollback** en el chat, **polling controlado por foco cada 5 segundos** (`useFocusEffect`) y sincronización cruzada de caché entre eventos, cupos, compras y bandeja de mensajes.
- **Calendario Interactivo Multiplataforma:** componente propio `SelectorFechaCalendario` (`date-fns` en español) que funciona de manera consistente en Web, Android e iOS, bloqueando fechas pasadas y evitando errores de tipeo manual.
- **Calidad Verificada:** **53 pruebas automatizadas** (30 en backend + 23 en frontend), documentación **OpenAPI 3.0 / Swagger UI** y auditoría **Lighthouse** en Web con **100/100 en Accesibilidad**, **100/100 en Buenas Prácticas** y **92/100 en SEO**.

---

## 🚀 Funcionalidades Principales

### 👤 Experiencia Comprador

- **Exploración y descubrimiento:** búsqueda textual con debounce (`300 ms`), filtro multicategoría, filtro de eventos futuros, ordenamiento por **precio, fecha o reputación del organizador** y paginación en servidor.
- **Favoritos:** guardado y remoción instantánea de eventos de interés por usuario.
- **Compra con control estricto de cupo:** selección de tipo de entrada (bloqueando opciones agotadas) y cantidad acotada al stock real; reserva inicial en estado `PENDIENTE` y pago simulado hacia `CONFIRMADA`.
- **Seguimiento de compras:** vista **Mis compras** filtrable por los 5 estados (`PENDIENTE`, `CONFIRMADA`, `UTILIZADA`, `CANCELADA`, `REEMBOLSADA`), historial de auditoría de transiciones y contador de días faltantes (_"Es hoy"_, _"Mañana"_, _"Faltan N días"_) para compras confirmadas.
- **Cancelación y reembolso:** diferenciación automática (`PENDIENTE → CANCELADA`, `CONFIRMADA → REEMBOLSADA`) con reintegro inmediato de cupo, siempre que la entrada no haya sido utilizada y el evento no haya ocurrido.
- **Chat integrado en la compra:** mensajería directa con el organizador accesible en cualquier estado desde el detalle de compra, desde **Mis compras** o desde el evento.
- **Reseñas verificadas:** calificación de 1 a 5 estrellas y comentario habilitados únicamente tras asistir al evento (`UTILIZADA`), sin duplicados por compra, impactando en tiempo real en la reputación del organizador.

### 📣 Experiencia Organizador

- **Publicación de eventos:** formulario dinámico (`useFieldArray`) para definir múltiples tipos de entrada con precio y cupo propios, galería de portadas y selección de fecha/hora mediante **calendario modal**.
- **Panel de ventas y ocupación:** métricas financieras (`recaudación total`, `entradas vendidas`, `capacidad total`, `porcentaje de ocupación`), barras de disponibilidad por tipo de entrada, compras agrupadas por estado y **check-in** (`CONFIRMADA → UTILIZADA`).
- **Bandeja de mensajes con notificaciones:** pestaña dedicada con **badge reactivo** de consultas sin responder, filtros (_Todas_ / _Sin responder_) y priorización automática de mensajes pendientes.

---

## 🏗️ Arquitectura del Sistema

```mermaid
flowchart LR
    subgraph Frontend ["Frontend · React Native + Expo (JS/JSX)"]
        UI["Pantallas y Componentes (Expo Router)"]
        CTX["SesionContext (AsyncStorage)"]
        RQ["Hooks TanStack Query (Caché, Optimistic UI, Polling)"]
        API["Cliente HTTP (peticionApi + ErrorApi)"]
        UI --> CTX
        UI --> RQ
        RQ --> API
    end

    subgraph Backend ["Backend · Node.js + Express 5 (ESM)"]
        RT["Routes + Zod Middleware (validateBody)"]
        CT["Controllers"]
        SV["Services (Orquestación de Casos de Uso)"]
        DM["Rich Domain Model (Evento, Compra, TipoEntrada, Resenia)"]
        RP["In-Memory Repositories (UUID + Seed)"]
        EH["Centralized errorHandler (400 / 401 / 403 / 404 / 409 / 422)"]

        RT --> CT --> SV
        SV --> DM
        SV --> RP
        RT -. errores .-> EH
        SV -. excepciones .-> EH
        DM -. reglas .-> EH
    end

    API -- "REST JSON (/api/*)" --> RT
```

### 🧠 Modelo de Dominio y Decisiones de Diseño

Se implementó un **Modelo de Dominio Rico** en `backend/src/models/` donde cada entidad resguarda sus propias invariantes y reglas de negocio:

1. **Roles contextuales en `Usuario`:** en lugar de duplicar tablas o jerarquías rígidas, cualquier usuario puede asistir a eventos o publicar los propios; la autorización se evalúa según su vínculo con cada recurso (`compra.esComprador`, `compra.esOrganizadorDelEvento`, `compra.esParticipanteDelChat`).
2. **Auditoría desacoplada (`CambioEstadoCompra`):** cada transición de estado registra `compra`, `estado`, `quien` y `fechaHora` en una entidad independiente sin sobrecargar la colección interna de `Compra`.
3. **Reglas de negocio protegidas en servidor:**
   - Recálculo de totales en el servidor (`tipoEntrada.precio * cantidad`) sin confiar en valores del cliente.
   - Bloqueo de compras sobre eventos finalizados (`EventoFinalizadoError` → `409`), auto-compras del organizador (`AutoCompraNoPermitidaError` → `409`), excesos de cupo (`CupoInsuficienteError` → `409`) y reseñas duplicadas o sobre entradas no utilizadas (`409`).
   - Restricción estricta de privacidad del chat a comprador y organizador (`UsuarioNoParticipanteDelChatError` → `403`).
4. **Resolución automática de host API en Frontend:** `frontend/src/api/config.js` detecta automáticamente `localhost` en Web, la IP LAN provista por Metro en **Expo Go** (dispositivo físico), variables de entorno `EXPO_PUBLIC_API_URL` o `10.0.2.2` en emulador Android.

```mermaid
classDiagram
    class EstadoCompra {
        <<enumeration>>
        PENDIENTE
        CONFIRMADA
        UTILIZADA
        CANCELADA
        REEMBOLSADA
    }

    class Categoria {
        +id: UUID
        +nombre: String
        +descripcion: String
    }

    class TipoEntrada {
        +id: UUID
        +nombre: String
        +descripcion: String
        +precio: Number
        +cupo: Int
        +hayCupoPara(cantidad) Boolean
        +descontarCupo(cantidad) void
        +reintegrarCupo(cantidad) void
    }

    class Usuario {
        +id: UUID
        +nombre: String
        +apellido: String
        +email: String
        +rol: String
        +favoritos: Evento[]
        +agregarFavorito(evento) void
        +quitarFavorito(evento) void
    }

    class Evento {
        +id: UUID
        +nombre: String
        +descripcion: String
        +categoria: Categoria
        +fecha: DateTime
        +tiposEntrada: TipoEntrada[]
        +multimedia: String[]
        +organizador: Usuario
        +tuPrecioEstaEntre(min, max) Boolean
        +precioMinimo() Number
        +cupoTotalDisponible() Int
        +diasParaElEvento() Int
    }

    class Mensaje {
        +id: UUID
        +usuario: Usuario
        +mensaje: String
        +enviado: DateTime
    }

    class Compra {
        +id: UUID
        +comprador: Usuario
        +evento: Evento
        +tipoEntrada: TipoEntrada
        +cantidad: Int
        +total: Number
        +estado: EstadoCompra
        +mensajes: Mensaje[]
        +actualizarEstado(estado) void
        +puedeCancelarse() Boolean
        +cancelar() void
        +diasFaltantesParaEvento() Int
        +agregarMensaje(usuario, mensaje) Mensaje
    }

    class CambioEstadoCompra {
        +id: UUID
        +compra: Compra
        +estado: EstadoCompra
        +quien: Usuario
        +fechaHora: DateTime
    }

    class Resenia {
        +id: UUID
        +compraId: UUID
        +comprador: Usuario
        +evento: Evento
        +detalle: String
        +puntuacion: Number
    }

    CambioEstadoCompra --> Compra
    CambioEstadoCompra --> EstadoCompra
    CambioEstadoCompra --> Usuario
    Compra --> Usuario : comprador
    Compra --> Evento : evento
    Compra --> TipoEntrada : tipoEntrada
    Compra --> EstadoCompra : estado
    Compra --> "*" Mensaje : mensajes
    Mensaje --> Usuario : usuario
    Resenia --> Usuario : comprador
    Resenia --> Evento : evento
    Usuario --> "*" Evento : favoritos
    Evento --> Usuario : organizador
    Evento --> Categoria : categoria
    Evento --> "*" TipoEntrada : tiposEntrada
```

---

## 🛠️ Stack Tecnológico

| Capa             | Tecnologías                                                                                                                                                                                           |
| :--------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Backend**      | Node.js (ESM), Express 5, Zod 4, Helmet, CORS, Morgan, Swagger UI (`swagger-ui-express`), `dotenv`                                                                                                    |
| **Frontend**     | React Native `0.88`, Expo SDK `58`, Expo Router, JavaScript (`.js`/`.jsx`), `@tanstack/react-query` v5, `react-hook-form`, Zod, `date-fns` (`es`), `expo-image`, `AsyncStorage`, `@expo/vector-icons` |
| **Testing & QA** | Node Test Runner nativo (`node:test` + `node:assert/strict`), Jest 30, `jest-expo`, `@testing-library/react-native` v14, Lighthouse                                                                   |

---

## 📁 Estructura del Proyecto

```text
.
├── backend/
│   ├── src/
│   │   ├── config/swagger.js          # Especificación OpenAPI 3.0 interactiva
│   │   ├── controllers/               # Controladores HTTP (Categorías, Usuarios, Eventos, Compras, Reseñas)
│   │   ├── data/seed.js               # Datos iniciales determinísticos con UUIDs fijos
│   │   ├── middlewares/
│   │   │   ├── errorHandler.js        # Mapeo centralizado de excepciones a HTTP status codes
│   │   │   └── validateRequest.js     # Middleware genérico de validación con Zod
│   │   ├── models/                    # Entidades de dominio, EstadoCompra y errores tipados
│   │   ├── repositories/              # Persistencia en memoria con generación de UUID
│   │   ├── routes/                    # Enrutadores RESTful por recurso
│   │   ├── services/                  # Orquestación de casos de uso y reglas de negocio
│   │   ├── validators/schemas.js      # Esquemas Zod para payloads de entrada
│   │   └── app.js                     # Configuración Express, middlewares y montaje de rutas
│   ├── tests/                         # 4 suites (30 tests): domain, repositories, services, api
│   └── server.js                      # Punto de entrada HTTP
│
└── frontend/
    ├── public/robots.txt              # Configuración SEO Web
    ├── src/
    │   ├── api/                       # Cliente HTTP base (peticionApi) y módulos por recurso
    │   ├── app/
    │   │   ├── (comprador)/           # Tabs Comprador: Explorar, Favoritos, Mis compras, Perfil
    │   │   ├── (organizador)/         # Tabs Organizador: Mis eventos, Mensajes (badge), Crear, Perfil
    │   │   ├── evento/[id]/           # Detalle, Compra de entradas y Dashboard de ventas
    │   │   ├── compra/[id]/           # Detalle + chat integrado, Chat full-screen y Calificar evento
    │   │   ├── login.jsx & registro.jsx
    │   │   └── _layout.jsx & +html.jsx
    │   ├── components/                # 19 componentes UI reutilizables (SelectorFechaCalendario, TarjetaEvento, BarraCupo...)
    │   ├── context/SesionContext.jsx  # Gestión de sesión, rol activo y persistencia local
    │   ├── hooks/                     # Hooks de TanStack Query (caché, optimistic updates, polling)
    │   ├── lib/                       # Formateo ARS / es-AR y configuración visual de estados
    │   └── tema.js                    # Tokens de diseño (colores WCAG AA, espaciado, tipografía)
    └── __tests__/                     # 5 suites (23 tests) con Jest + React Native Testing Library
```

---

## 📡 API RESTful & Documentación OpenAPI

Con el backend activo, la documentación interactiva completa está disponible en **`http://localhost:3000/api-docs`** (y el esquema JSON en `/api-docs.json`).

| Recurso             |               Método                | Endpoint                                  | Descripción                                                                                                                                                                              |
| :------------------ | :---------------------------------: | :---------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Sistema**         |                `GET`                | `/api/health`                             | Healthcheck del servidor.                                                                                                                                                                |
| **Sistema**         |               `POST`                | `/api/seed`                               | Restaura los datos iniciales en memoria.                                                                                                                                                 |
| **Auth / Usuarios** |               `POST`                | `/api/usuarios/registro`                  | Registro de usuario validando email único (`409`).                                                                                                                                       |
| **Auth / Usuarios** |               `POST`                | `/api/usuarios/login`                     | Autenticación de credenciales (`401` si son inválidas).                                                                                                                                  |
| **Usuarios**        |                `GET`                | `/api/usuarios/:id/reputacion`            | Promedio e historial de reseñas de un organizador.                                                                                                                                       |
| **Favoritos**       |      `GET` / `POST` / `DELETE`      | `/api/usuarios/:id/favoritos(/:eventoId)` | Gestión de eventos favoritos del usuario.                                                                                                                                                |
| **Categorías**      |           `GET` / `POST`            | `/api/categorias`                         | Listado y creación de categorías.                                                                                                                                                        |
| **Eventos**         |                `GET`                | `/api/eventos`                            | Búsqueda, filtros (`texto`, `categoriaIds`, `precioMin/Max`, `soloFuturos`, `soloConCupo`, `organizadorId`), ordenamiento (`precio`, `fecha`, `puntaje`) y paginación (`page`, `limit`). |
| **Eventos**         |           `GET` / `POST`            | `/api/eventos(/:id)`                      | Detalle enriquecido (con reputación) y publicación de eventos futuros.                                                                                                                   |
| **Ventas**          |                `GET`                | `/api/eventos/:eventoId/compras`          | Métricas financieras/ocupación, compras por estado y cupos por tipo (Organizador).                                                                                                       |
| **Compras**         |                `GET`                | `/api/compras`                            | Compras por `compradorId`, por `eventoId` o bandeja del organizador (`organizadorId` + `soloConMensajes=true`).                                                                          |
| **Compras**         | `GET` / `POST` / `PATCH` / `DELETE` | `/api/compras(/:id)`                      | Detalle, reserva con descuento de cupo, pago/check-in y cancelación con reembolso.                                                                                                       |
| **Chat**            |           `GET` / `POST`            | `/api/compras/:id/mensajes`               | Historial y envío de mensajes restringido a comprador y organizador (`403`).                                                                                                             |
| **Reseñas**         |           `GET` / `POST`            | `/api/resenias`                           | Consulta por evento/organizador y creación de reseñas sobre compras `UTILIZADA`.                                                                                                         |

---

## ⚙️ Instalación y Ejecución Local

### Requisitos previos

- **Node.js** `v20+` (recomendado `v22+`) y `npm`.

### 1. Clonar el repositorio

```bash
git clone <url-del-repositorio>
cd 2026-2C-lu-sa-TPI-Rabaglia-Sabrina
```

### 2. Levantar el Backend

```bash
cd backend
npm install
npm run dev
```

- API disponible en: `http://localhost:3000/api`
- Swagger UI en: `http://localhost:3000/api-docs`

### 3. Levantar el Frontend (en una segunda terminal)

```bash
cd frontend
npm install
npx expo start
```

Desde la consola de Expo podés abrir la app en:

- **Web:** presionar `w` (`http://localhost:8081`)
- **Android Emulator:** presionar `a`
- **Dispositivo físico (Expo Go):** escanear el QR en la misma red Wi-Fi _(la URL del backend se resuelve automáticamente desde la IP LAN de Metro; opcionalmente puede definirse `EXPO_PUBLIC_API_URL` en `frontend/.env`)_.

---

## 🧪 Pruebas Automatizadas y Calidad

El proyecto cuenta con **53 tests automatizados** en 9 suites que validan desde las invariantes de dominio hasta los componentes interactivos de React Native:

```bash
# Backend — 30 tests (4 suites: domain, repositories, services, api)
cd backend
npm test

# Frontend — 23 tests (5 suites: formato, clienteApi, componentesEventos, componentesCompras, selectorFechaCalendario)
cd frontend
npm test -- --watchAll=false
```

### Auditoría Lighthouse (Expo Web)

- **Accesibilidad:** `100 / 100` (contraste WCAG AA, etiquetas `accessibilityLabel`, textos alternativos en imágenes, controles sin anidamiento ilegal de botones).
- **Buenas Prácticas:** `100 / 100` (cero errores de consola, imágenes optimizadas en WebP).
- **SEO:** `92 / 100` (`robots.txt`, metadatos HTML y estructura semántica).

---

## 🌱 Datos de Prueba Precargados (`seed.js`)

Al iniciar el backend se precargan automáticamente **6 categorías**, **7 usuarios**, **12 eventos** (3 páginas completas de 4, incluyendo eventos futuros, 1 evento agotado y 2 finalizados), **11 compras** cubriendo los 5 estados y **4 reseñas**. Todas las cuentas utilizan la contraseña **`123456`**:

| Rol sugerido     | Nombre           | Email                    | Escenarios listos para probar                                                                                             |
| :--------------- | :--------------- | :----------------------- | :------------------------------------------------------------------------------------------------------------------------ |
| **Compradora**   | Lucía Gómez      | `lucia@ticketit.com`     | Compras en los 5 estados, evento agotado para mañana, chat activo, y **2 compras `UTILIZADA` listas para calificar**.     |
| **Comprador**    | Mateo Fernández  | `mateo@ticketit.com`     | Compra `PENDIENTE` lista para pagar y compra `UTILIZADA` lista para reseñar.                                              |
| **Compradora**   | Valentina Rossi  | `valentina@ticketit.com` | Compra confirmada con consulta enviada al organizador y compra `UTILIZADA` lista para reseñar.                            |
| **Organizador**  | Martín Productor | `martin@ticketit.com`    | Múltiples eventos publicados, dashboard de ventas con recaudación/cupos y **bandeja de mensajes con consulta pendiente**. |
| **Organizadora** | Sofía Innovación | `sofia@ticketit.com`     | Eventos de conferencias, festivales y gastronomía con métricas activas.                                                   |
| **Organizador**  | Diego Deportes   | `diego@ticketit.com`     | Evento agotado (`Final Liga Metropolitana de Básquet`) y evento pasado (`Maratón 10K`).                                   |
