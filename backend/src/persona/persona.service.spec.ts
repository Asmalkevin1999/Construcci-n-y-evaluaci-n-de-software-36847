import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, TestingModule } from '@nestjs/testing';
import { Repository } from 'typeorm';
import { Persona } from './entities/persona.entity.js';
import { PersonaService } from './persona.service.js';

describe('PersonaService', () => {
  let service: PersonaService;
  let personaRepository: Pick<Repository<Persona>, 'findOneBy'>;

  beforeEach(async () => {
    personaRepository = {
      findOneBy: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PersonaService,
        {
          provide: getRepositoryToken(Persona),
          useValue: personaRepository,
        },
      ],
    }).compile();

    service = module.get<PersonaService>(PersonaService);
  });

  it('returns 404 when a person does not exist', async () => {
    vi.mocked(personaRepository.findOneBy).mockResolvedValue(null);

    await expect(service.findOne('missing-id')).rejects.toMatchObject({
      status: 404,
    });
  });
});
