import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateRolDto } from './create-rol.dto.js';

export class UpdateRolDto extends PartialType(CreateRolDto) {
  @IsOptional()
  @IsBoolean()
  estado?: boolean;
}
