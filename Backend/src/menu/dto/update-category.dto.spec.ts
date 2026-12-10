import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateCategoryDto } from './update-category.dto.js';

describe('UpdateCategoryDto', () => {
  it('accepts trimmed English and Khmer names and optional sort order', async () => {
    const dto = plainToInstance(UpdateCategoryDto, {
      name: '  Drinks  ',
      nameKm: '  ភេសជ្ជៈ  ',
      sortOrder: 3,
    });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.name).toBe('Drinks');
    expect(dto.nameKm).toBe('ភេសជ្ជៈ');
  });

  it('rejects an English name that is empty after trimming', async () => {
    const dto = plainToInstance(UpdateCategoryDto, { name: '   ' });
    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'name')).toBe(true);
  });

  it('allows clearing the optional Khmer name', async () => {
    const dto = plainToInstance(UpdateCategoryDto, { nameKm: '   ' });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.nameKm).toBeNull();
  });
});
