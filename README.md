# Sistema Bibliotecario

Primer incremento del laboratorio de Construcción y Evolución del Software:
modelo inicial de identidad, PostgreSQL en Docker y CRUD REST de personas con
NestJS, TypeORM y PostgreSQL.

## Requisitos

- Node.js LTS y npm
- Docker Desktop con Docker Compose
- Git

## Configuración

Desde la raíz del proyecto:

```powershell
Copy-Item .env.example .env
```

Edita `.env` y reemplaza `POSTGRES_PASSWORD` por una contraseña local. El
archivo `.env` está excluido de Git.

Inicia PostgreSQL y el esquema:

```powershell
docker compose up -d
docker compose ps
```

El esquema se ejecuta automáticamente al crear por primera vez el volumen
`biblioteca_pgdata`. Para revisar la base de datos con DBeaver, usa host
`localhost`, puerto `5434`, base `biblioteca_db`, usuario `biblioteca` y la
contraseña de `.env`.

Instala y ejecuta el backend:

```powershell
Set-Location backend
npm install
npm run start:dev
```

La API escucha en `http://localhost:3000`. TypeORM mantiene
`synchronize: false`: las tablas se administran mediante el SQL versionado en
`database/01_schema.sql`.

## Modelo de datos

El DER preliminar separa identidad, catálogo y circulación. En este primer
incremento el SQL crea `persona`, `usuario`, `rol` y `usuario_rol`; el backend
implementa el CRUD de `persona` y `rol`. Las entidades de catálogo y circulación
quedan para la continuación del laboratorio.

```mermaid
erDiagram
    PERSONA ||--o| USUARIO : "puede tener"
    USUARIO ||--o{ USUARIO_ROL : asigna
    ROL ||--o{ USUARIO_ROL : contiene
    LIBRO ||--|{ EJEMPLAR : tiene
    USUARIO ||--o{ PRESTAMO : realiza
    EJEMPLAR ||--o{ PRESTAMO : participa
    USUARIO ||--o{ RESERVA : realiza
    LIBRO ||--o{ RESERVA : recibe

    PERSONA {
        uuid id_persona PK
        varchar nombres
        varchar apellidos
        varchar identificacion UK
        varchar correo
        varchar telefono
        boolean estado
    }
    USUARIO {
        uuid id_usuario PK
        uuid id_persona FK,UK
        varchar username UK
        varchar password_hash
        boolean estado
        timestamp fecha_creacion
    }
    ROL {
        uuid id_rol PK
        varchar nombre UK
        varchar descripcion
        boolean estado
    }
    USUARIO_ROL {
        uuid id_usuario_rol PK
        uuid id_usuario FK
        uuid id_rol FK
        timestamp fecha_asignacion
        boolean estado
    }
    LIBRO {
        uuid id_libro PK
    }
    EJEMPLAR {
        uuid id_ejemplar PK
        uuid id_libro FK
    }
    PRESTAMO {
        uuid id_prestamo PK
        uuid id_usuario FK
        uuid id_ejemplar FK
    }
    RESERVA {
        uuid id_reserva PK
        uuid id_usuario FK
        uuid id_libro FK
    }
```

Una persona puede no tener cuenta; cada usuario pertenece a una única persona.
La relación N:M entre usuarios y roles se resuelve con `usuario_rol`, cuya
pareja `(id_usuario, id_rol)` es única. La disponibilidad de ejemplares y las
reglas de concurrencia de préstamos/reservas se definirán en una etapa
posterior. La devolución se manejará como evento, salvo que se requiera guardar
una evidencia independiente.

## API Persona

| Método   | Ruta           | Resultado                        |
| -------- | -------------- | -------------------------------- |
| `POST`   | `/persona`     | Crea una persona y retorna `201` |
| `GET`    | `/persona`     | Lista personas                   |
| `GET`    | `/persona/:id` | Consulta por UUID                |
| `PATCH`  | `/persona/:id` | Actualiza campos enviados        |
| `DELETE` | `/persona/:id` | Elimina y retorna `204`          |

El DTO valida nombres, apellidos, identificación, correo y teléfono. Los UUID
incorrectos retornan `400`, los recursos inexistentes `404` y los datos no
válidos `400`.

Ejemplo de prueba en PowerShell (con el backend activo):

```powershell
$persona = @{
  nombres = "Ana"
  apellidos = "Perez"
  identificacion = "1720856433"
  correo = "ana.prueba@example.com"
  telefono = "0991234567"
} | ConvertTo-Json

$creada = Invoke-RestMethod -Uri "http://localhost:3000/persona" `
  -Method Post -ContentType "application/json" -Body $persona
$id = $creada.id_persona

Invoke-RestMethod -Uri "http://localhost:3000/persona" -Method Get
Invoke-RestMethod -Uri "http://localhost:3000/persona/$id" -Method Get

$cambio = @{ telefono = "0989898980" } | ConvertTo-Json
Invoke-RestMethod -Uri "http://localhost:3000/persona/$id" `
  -Method Patch -ContentType "application/json" -Body $cambio
Invoke-RestMethod -Uri "http://localhost:3000/persona/$id" -Method Delete
```

Pruebas y compilación:

```powershell
Set-Location backend
npm test
npm run test:cov -- --runTestsByPath src/persona/persona.service.spec.ts
npm run build
```

Las pruebas unitarias de `PersonaService` usan Jest y mocks del repositorio;
no requieren Docker, PostgreSQL ni el servidor NestJS. El reporte HTML de
cobertura queda en `backend/coverage/lcov-report/index.html`, excluido de Git.
La matriz de casos y los resultados del laboratorio están en
[`backend/docs/laboratorio-02-pruebas-unitarias.md`](backend/docs/laboratorio-02-pruebas-unitarias.md).

## Integración continua

El workflow `.github/workflows/ci.yml` se ejecuta en cada push y pull request.
Instala las dependencias con `npm ci`, ejecuta las pruebas unitarias con
cobertura, compila el backend y ejecuta las pruebas de integración contra un
servicio PostgreSQL 17 aislado. Para el job de integración, configura el secreto
`DB_TEST_PASSWORD` en GitHub en **Settings > Secrets and variables > Actions**.
El lint y las pruebas unitarias incluyen también el módulo `rol`.

Localmente, `npm run test:unit` no requiere PostgreSQL; `npm run test:integration`
requiere la base `biblioteca_test_db` en el puerto `5435` y la variable
`DB_TEST_PASSWORD`.

## Git

El repositorio usa `master` como base y las ramas de trabajo `pruebas` y
`desarrollo`. El SQL, Docker Compose y backend deben versionarse; `.env`,
dependencias instaladas y compilados no.
