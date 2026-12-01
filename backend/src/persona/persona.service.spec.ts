import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, TestingModule } from '@nestjs/testing';
import { DeepPartial, FindManyOptions, FindOptionsWhere } from 'typeorm';
import { CreatePersonaDto } from './dto/create-persona.dto.js';
import { UpdatePersonaDto } from './dto/update-persona.dto.js';
import { Persona } from './entities/persona.entity.js';
import { PersonaService } from './persona.service.js';

const PERSONA_ID = '550e8400-e29b-41d4-a716-446655440000';

const createDto: CreatePersonaDto = {
  nombres: 'Ana',
  apellidos: 'Perez',
  identificacion: '1720856433',
  correo: 'ana.prueba@example.com',
  telefono: '0991234567',
};

const makePersona = (): Persona =>
  Object.assign(new Persona(), {
    id_persona: PERSONA_ID,
    nombres: createDto.nombres,
    apellidos: createDto.apellidos,
    identificacion: createDto.identificacion,
    correo: createDto.correo,
    telefono: createDto.telefono ?? null,
    estado: true,
  });

describe('PersonaService', () => {
  let service: PersonaService;
  let module: TestingModule;
  let repository: {
    create: ReturnType<typeof jest.fn<(dto: DeepPartial<Persona>) => Persona>>;
    save: ReturnType<typeof jest.fn<(persona: Persona) => Promise<Persona>>>;
    find: ReturnType<
      typeof jest.fn<(options?: FindManyOptions<Persona>) => Promise<Persona[]>>
    >;
    findOneBy: ReturnType<
      typeof jest.fn<
        (where: FindOptionsWhere<Persona>) => Promise<Persona | null>
      >
    >;
    merge: ReturnType<
      typeof jest.fn<(persona: Persona, dto: DeepPartial<Persona>) => Persona>
    >;
    remove: ReturnType<typeof jest.fn<(persona: Persona) => Promise<Persona>>>;
  };

  beforeEach(async () => {
    const persona = makePersona();
    repository = {
      create: jest.fn((dto: DeepPartial<Persona>) =>
        Object.assign(new Persona(), persona, dto),
      ),
      save: jest.fn(async (value: Persona) => value),
      find: jest.fn(async (_options?: FindManyOptions<Persona>) => [persona]),
      findOneBy: jest.fn(async (_where: FindOptionsWhere<Persona>) => persona),
      merge: jest.fn((value: Persona, dto: DeepPartial<Persona>) =>
        Object.assign(value, dto),
      ),
      remove: jest.fn(async (value: Persona) => value),
    };

    module = await Test.createTestingModule({
      providers: [
        PersonaService,
        {
          provide: getRepositoryToken(Persona),
          useValue: repository,
        },
      ],
    }).compile();

    service = module.get<PersonaService>(PersonaService);
  });

  afterEach(async () => {
    await module.close();
  });

  it('C01: crea y guarda una persona', async () => {
    const expected = makePersona();
    repository.create.mockReturnValue(expected);
    repository.save.mockResolvedValue(expected);

    const result = await service.create(createDto);

    expect(repository.create).toHaveBeenCalledWith(createDto);
    expect(repository.save).toHaveBeenCalledWith(expected);
    expect(result).toBe(expected);
  });

  it('C02: propaga el error si falla el guardado', async () => {
    const error = new Error('No fue posible guardar la persona');
    repository.save.mockRejectedValue(error);

    await expect(service.create(createDto)).rejects.toBe(error);
    expect(repository.create).toHaveBeenCalledWith(createDto);
  });

  it('C03: devuelve la lista de personas ordenada', async () => {
    const expected = [makePersona()];
    repository.find.mockResolvedValue(expected);

    const result = await service.findAll();

    expect(repository.find).toHaveBeenCalledWith({
      order: { apellidos: 'ASC', nombres: 'ASC' },
    });
    expect(result).toBe(expected);
  });

  it('C04: propaga el error si falla la consulta de la lista', async () => {
    const error = new Error('No fue posible consultar las personas');
    repository.find.mockRejectedValue(error);

    await expect(service.findAll()).rejects.toBe(error);
  });

  it('C05: devuelve una persona existente', async () => {
    const expected = makePersona();
    repository.findOneBy.mockResolvedValue(expected);

    const result = await service.findOne(PERSONA_ID);

    expect(repository.findOneBy).toHaveBeenCalledWith({
      id_persona: PERSONA_ID,
    });
    expect(result).toBe(expected);
  });

  it('C06: rechaza un ID que no existe', async () => {
    repository.findOneBy.mockResolvedValue(null);

    await expect(service.findOne(PERSONA_ID)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('C07: actualiza y guarda una persona existente', async () => {
    const persona = makePersona();
    const changes: UpdatePersonaDto = { telefono: '0989898980' };
    repository.findOneBy.mockResolvedValue(persona);

    const result = await service.update(PERSONA_ID, changes);

    expect(repository.merge).toHaveBeenCalledWith(persona, changes);
    expect(repository.save).toHaveBeenCalledWith(persona);
    expect(result.telefono).toBe(changes.telefono);
  });

  it('C08: rechaza la actualización de una persona inexistente', async () => {
    repository.findOneBy.mockResolvedValue(null);

    await expect(
      service.update(PERSONA_ID, { telefono: '0989898980' }),
    ).rejects.toThrow(NotFoundException);
    expect(repository.merge).not.toHaveBeenCalled();
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('C09: elimina una persona existente', async () => {
    const persona = makePersona();
    repository.findOneBy.mockResolvedValue(persona);

    await expect(service.remove(PERSONA_ID)).resolves.toBeUndefined();

    expect(repository.remove).toHaveBeenCalledWith(persona);
  });

  it('C10: rechaza la eliminación de una persona inexistente', async () => {
    repository.findOneBy.mockResolvedValue(null);

    await expect(service.remove(PERSONA_ID)).rejects.toThrow(NotFoundException);
    expect(repository.remove).not.toHaveBeenCalled();
  });
});
