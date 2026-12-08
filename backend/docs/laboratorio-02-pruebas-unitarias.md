# Laboratorio 02: pruebas unitarias de PersonaService

## Alcance y aislamiento

Las pruebas están en `src/persona/persona.service.spec.ts` y usan Jest,
`Test.createTestingModule()` y `getRepositoryToken(Persona)`. El proveedor
`useValue` sustituye al repositorio TypeORM; no se inicia PostgreSQL ni el
servidor NestJS. Cada caso usa mocks nuevos y sigue Arrange, Act, Assert.

## Matriz de casos

| Caso | Método    | Escenario                   | Mock principal                               | Resultado y aserción                                            |
| ---- | --------- | --------------------------- | -------------------------------------------- | --------------------------------------------------------------- |
| C01  | `create`  | Registro correcto           | `create` retorna entidad; `save` resuelve    | Retorna la entidad; ambos métodos reciben los valores esperados |
| C02  | `create`  | Falla el guardado           | `save` rechaza                               | Propaga el mismo error                                          |
| C03  | `findAll` | Consulta correcta           | `find` resuelve una lista                    | Retorna la lista y solicita orden por apellidos/nombres         |
| C04  | `findAll` | Falla la consulta           | `find` rechaza                               | Propaga el mismo error                                          |
| C05  | `findOne` | UUID existente              | `findOneBy` retorna Persona                  | Retorna la entidad y busca por `id_persona`                     |
| C06  | `findOne` | UUID inexistente            | `findOneBy` retorna `null`                   | Rechaza con `NotFoundException`                                 |
| C07  | `update`  | Actualiza Persona existente | `findOneBy` retorna Persona; `save` resuelve | Fusiona los cambios y guarda la entidad                         |
| C08  | `update`  | Persona inexistente         | `findOneBy` retorna `null`                   | Rechaza con `NotFoundException`; no fusiona ni guarda           |
| C09  | `remove`  | Elimina Persona existente   | `findOneBy` y `remove` resuelven             | Llama `remove` con la entidad encontrada                        |
| C10  | `remove`  | Persona inexistente         | `findOneBy` retorna `null`                   | Rechaza con `NotFoundException`; no llama `remove`              |

## Ejecución y cobertura

Suite completa:

```powershell
npm test -- --runTestsByPath src/persona/persona.service.spec.ts
```

Cobertura inicial, ejecutando solo C01 y C06:

```powershell
npm run test:cov -- --runTestsByPath src/persona/persona.service.spec.ts --testNamePattern="C01|C06"
```

Cobertura final, ejecutando los diez casos:

```powershell
npm run test:cov -- --runTestsByPath src/persona/persona.service.spec.ts
```

| Medición de `PersonaService`               | Sentencias |  Ramas | Funciones | Líneas |
| ------------------------------------------ | ---------: | -----: | --------: | -----: |
| Inicial: C01 y C06 (2 pasaron, 8 omitidos) |     53.33% | 66.66% |       50% |    50% |
| Final: C01-C10 (10 pasaron)                |       100% | 83.33% |      100% |   100% |

La suite final supera la meta del 80% de sentencias y ramas. El HTML se genera
en `coverage/lcov-report/index.html`; `backend/coverage/` está excluido de Git.

## Regresión controlada

Con los diez tests aprobados, se sustituyó temporalmente la excepción de
`findOne()` por `return null as unknown as Persona`. La suite detectó tres
fallos:

- **C06:** la promesa resolvió `null` en vez de rechazar con `NotFoundException`.
- **C08:** la actualización terminó en `TypeError` al fusionar los cambios,
  en lugar del `NotFoundException` esperado.
- **C10:** la eliminación resolvió sin error en vez de rechazar con
  `NotFoundException`.

Los otros siete casos pasaron. Se restauró la implementación original y se
volvió a ejecutar la suite: los diez casos quedaron aprobados. La modificación
temporal no forma parte del código entregado.

## Asistencia de IA y decisiones

La revisión se hizo en esta sesión con Copilot SDK en VS Code; no se ejecutó
Codex como producto independiente. Prompts de análisis usados como guía:

1. «Analiza `PersonaService` y enumera para cada método sus resultados
   exitosos y fallidos. No inventes métodos ni cambies la implementación.»
2. «Revisa estos diez casos con Arrange-Act-Assert. Comprueba que cada método
   usa mocks TypeORM, que `NotFoundException` se comprueba y que no se requiere
   PostgreSQL.»

La revisión confirmó que el servicio propaga directamente los errores del
repositorio y que `update` y `remove` dependen del resultado de `findOne`.
Jest verificó esos comportamientos; las respuestas de IA no se tomaron como
evidencia de ejecución.

Decisiones técnicas:

1. Se inyectó un repositorio simulado mediante `getRepositoryToken(Persona)`
   para probar el servicio sin base de datos.
2. Se configuró Jest en modo ESM con `ts-jest` y `--experimental-vm-modules`,
   porque la aplicación y NestJS 12 usan módulos ESM; no se cambió el formato
   del backend a CommonJS.
3. Las pruebas de errores de persistencia verifican que el servicio propaga
   los rechazos tal como está implementado, en vez de asumir conversiones a
   excepciones HTTP que el servicio no realiza.
