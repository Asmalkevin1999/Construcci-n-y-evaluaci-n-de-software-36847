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
import { CreateRolDto } from './dto/create-rol.dto.js';
import { UpdateRolDto } from './dto/update-rol.dto.js';
import { Rol } from './entities/rol.entity.js';
import { RolService } from './rol.service.js';

const ROL_ID = '550e8400-e29b-41d4-a716-446655440000';

const createDto: CreateRolDto = {
  nombre: 'Administrador',
  descripcion: 'Gestiona el sistema',
};

const makeRol = (): Rol =>
  Object.assign(new Rol(), {
    id_rol: ROL_ID,
    nombre: createDto.nombre,
    descripcion: createDto.descripcion,
    estado: true,
  });

describe('RolService', () => {
  let service: RolService;
  let module: TestingModule;
  let repository: {
    create: ReturnType<typeof jest.fn<(dto: DeepPartial<Rol>) => Rol>>;
    save: ReturnType<typeof jest.fn<(rol: Rol) => Promise<Rol>>>;
    find: ReturnType<
      typeof jest.fn<(options?: FindManyOptions<Rol>) => Promise<Rol[]>>
    >;
    findOneBy: ReturnType<
      typeof jest.fn<(where: FindOptionsWhere<Rol>) => Promise<Rol | null>>
    >;
    merge: ReturnType<
      typeof jest.fn<(rol: Rol, dto: DeepPartial<Rol>) => Rol>
    >;
    remove: ReturnType<typeof jest.fn<(rol: Rol) => Promise<Rol>>>;
  };

  beforeEach(async () => {
    const rol = makeRol();

    repository = {
      create: jest.fn((dto: DeepPartial<Rol>) =>
        Object.assign(new Rol(), rol, dto),
      ),
      save: jest.fn(async (value: Rol) => value),
      find: jest.fn(async () => [rol]),
      findOneBy: jest.fn(async () => rol),
      merge: jest.fn((value: Rol, dto: DeepPartial<Rol>) =>
        Object.assign(value, dto),
      ),
      remove: jest.fn(async (value: Rol) => value),
    };

    module = await Test.createTestingModule({
      providers: [
        RolService,
        {
          provide: getRepositoryToken(Rol),
          useValue: repository,
        },
      ],
    }).compile();

    service = module.get<RolService>(RolService);
  });

  afterEach(async () => {
    await module.close();
  });

  it('crea y guarda un rol', async () => {
    const expected = makeRol();
    repository.create.mockReturnValue(expected);
    repository.save.mockResolvedValue(expected);

    const result = await service.create(createDto);

    expect(repository.create).toHaveBeenCalledWith(createDto);
    expect(repository.save).toHaveBeenCalledWith(expected);
    expect(result).toBe(expected);
  });

  it('devuelve los roles ordenados por nombre', async () => {
    const expected = [makeRol()];
    repository.find.mockResolvedValue(expected);

    const result = await service.findAll();

    expect(repository.find).toHaveBeenCalledWith({
      order: { nombre: 'ASC' },
    });
    expect(result).toBe(expected);
  });

  it('devuelve un rol existente', async () => {
    const expected = makeRol();
    repository.findOneBy.mockResolvedValue(expected);

    const result = await service.findOne(ROL_ID);

    expect(repository.findOneBy).toHaveBeenCalledWith({ id_rol: ROL_ID });
    expect(result).toBe(expected);
  });

  it('rechaza un ID que no existe', async () => {
    repository.findOneBy.mockResolvedValue(null);

    await expect(service.findOne(ROL_ID)).rejects.toThrow(NotFoundException);
  });

  it('actualiza y guarda un rol existente', async () => {
    const rol = makeRol();
    const changes: UpdateRolDto = { estado: false };
    repository.findOneBy.mockResolvedValue(rol);

    const result = await service.update(ROL_ID, changes);

    expect(repository.merge).toHaveBeenCalledWith(rol, changes);
    expect(repository.save).toHaveBeenCalledWith(rol);
    expect(result.estado).toBe(false);
  });

  it('rechaza la actualización de un rol inexistente', async () => {
    repository.findOneBy.mockResolvedValue(null);

    await expect(
      service.update(ROL_ID, { estado: false }),
    ).rejects.toThrow(NotFoundException);

    expect(repository.merge).not.toHaveBeenCalled();
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('elimina un rol existente', async () => {
    const rol = makeRol();
    repository.findOneBy.mockResolvedValue(rol);

    await expect(service.remove(ROL_ID)).resolves.toBeUndefined();

    expect(repository.remove).toHaveBeenCalledWith(rol);
  });

  it('rechaza la eliminación de un rol inexistente', async () => {
    repository.findOneBy.mockResolvedValue(null);

    await expect(service.remove(ROL_ID)).rejects.toThrow(NotFoundException);
    expect(repository.remove).not.toHaveBeenCalled();
  });
});
