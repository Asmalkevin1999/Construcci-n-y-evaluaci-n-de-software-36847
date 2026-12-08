import { randomUUID } from 'node:crypto';
import { NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CreatePersonaDto } from './dto/create-persona.dto.js';
import { Persona } from './entities/persona.entity.js';
import { PersonaService } from './persona.service.js';

describe('PersonaService (integración)', () => {
  let dataSource: DataSource;
  let service: PersonaService;
  const correo = `integracion-${randomUUID()}@example.com`;
  const identificacion = randomUUID().replaceAll('-', '').slice(0, 20);

  beforeAll(async () => {
    const password = process.env.DB_TEST_PASSWORD;
    if (!password) {
      throw new Error('Debe configurar DB_TEST_PASSWORD para las pruebas de integración.');
    }

    dataSource = new DataSource({
      type: 'postgres',
      host: process.env.DB_HOST ?? 'localhost',
      port: Number(process.env.DB_PORT ?? '5435'),
      username: process.env.DB_USER ?? 'biblioteca_test',
      password,
      database: process.env.DB_NAME ?? 'biblioteca_test_db',
      entities: [Persona],
      synchronize: true,
    });
    await dataSource.initialize();
    service = new PersonaService(dataSource.getRepository(Persona));
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      try {
        await dataSource.getRepository(Persona).delete({ correo });
      } finally {
        await dataSource.destroy();
      }
    }
  });

  it('persiste las operaciones CRUD de una persona en PostgreSQL', async () => {
    const createDto: CreatePersonaDto = {
      nombres: 'Ana',
      apellidos: 'Perez',
      identificacion,
      correo,
      telefono: '0991234567',
    };

    const creada = await service.create(createDto);
    const personaId = creada.id_persona;

    await expect(service.findOne(personaId)).resolves.toMatchObject(createDto);
    await expect(service.findAll()).resolves.toContainEqual(
      expect.objectContaining({ id_persona: personaId }),
    );

    const actualizada = await service.update(personaId, {
      telefono: '0989898980',
    });
    expect(actualizada.telefono).toBe('0989898980');

    await service.remove(personaId);
    await expect(service.findOne(personaId)).rejects.toThrow(NotFoundException);
  });
});
