import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AccountController } from './account.controller.js';

describe('AccountController - checkSlugAvailability', () => {
  let controller: AccountController;
  let serviceMock: any;

  beforeEach(() => {
    serviceMock = {
      checkSlugAvailability: vi.fn(),
      getAccount: vi.fn(),
      updateProfile: vi.fn(),
      updateSettings: vi.fn(),
      updatePassword: vi.fn(),
      deleteAccount: vi.fn(),
    };

    controller = new AccountController(serviceMock);
  });

  it('delegates checkSlugAvailability to service with userId and slug query', async () => {
    serviceMock.checkSlugAvailability.mockResolvedValue({ available: true });

    const req = { user: { id: 'user-123' } } as any;
    const result = await controller.checkSlugAvailability(req, 'my-slug');

    expect(serviceMock.checkSlugAvailability).toHaveBeenCalledWith('user-123', 'my-slug');
    expect(result).toEqual({ available: true });
  });
});
