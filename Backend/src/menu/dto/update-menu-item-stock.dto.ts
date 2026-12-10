import { IsBoolean } from 'class-validator';

export class UpdateMenuItemStockDto {
  @IsBoolean()
  inStock: boolean;
}
