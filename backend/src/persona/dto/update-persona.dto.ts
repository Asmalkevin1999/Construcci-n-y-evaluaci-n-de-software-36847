import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreatePersonaDto } from './create-persona.dto.js';

export class UpdatePersonaDto extends PartialType(CreatePersonaDto) {
  @IsOptional()
  @IsBoolean()
  estado?: boolean;
}
