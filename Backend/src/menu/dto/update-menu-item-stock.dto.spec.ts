import { describe, it, expect } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateMenuItemStockDto } from './update-menu-item-stock.dto.js';

describe('UpdateMenuItemStockDto', () => {
  it('accepts a boolean inStock value', async () => {
    const dto = plainToInstance(UpdateMenuItemStockDto, { inStock: false });

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
    expect(dto.inStock).toBe(false);
  });

  it('rejects a missing inStock value', async () => {
    const dto = plainToInstance(UpdateMenuItemStockDto, {});

    const errors = await validate(dto);
    expect(errors.some((error) => error.property === 'inStock')).toBe(true);
  });

  it('rejects a non-boolean inStock value', async () => {
    const dto = plainToInstance(UpdateMenuItemStockDto, { inStock: 'false' });

    const errors = await validate(dto);
    expect(errors.some((error) => error.property === 'inStock')).toBe(true);
  });
});
