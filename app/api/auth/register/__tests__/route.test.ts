import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockSignUp, mockMaybeSingle } = vi.hoisted(() => ({
  mockSignUp: vi.fn(),
  mockMaybeSingle: vi.fn().mockResolvedValue({ data: null }),
}));

vi.mock('@/infrastructure/config/supabase', () => ({
  supabase: {
    auth: {
      signUp: mockSignUp,
    },
  },
  getSupabaseAdmin: vi.fn(() => ({
    auth: {
      signUp: mockSignUp,
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: mockMaybeSingle,
        })),
      })),
    })),
  })),
}));

import { POST } from '../route';

const validPayload = {
  firstName: 'Test',
  lastName: 'User',
  email: 'test@example.com',
  password: 'Password123!',
  phoneNumber: '3001234567',
  documentType: 'CC',
  documentNumber: '1234567890',
  isAdult: true,
};

describe('POST /api/auth/register', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockMaybeSingle.mockReset().mockResolvedValue({ data: null });
  });

  it('registra usuario exitosamente', async () => {
    mockSignUp.mockResolvedValue({
      data: { user: { id: 'new-user', identities: [{}] } },
      error: null,
    });

    const request = new Request('http://localhost/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validPayload),
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.userId).toBe('new-user');
  });

  it('retorna 409 si email duplicado en admin check', async () => {
    mockMaybeSingle.mockResolvedValueOnce({ data: { id: 'existing-user' } });

    const request = new Request('http://localhost/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validPayload),
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.error).toBe('email');
    expect(mockSignUp).not.toHaveBeenCalled();
  });

  it('retorna 409 si documento duplicado en admin check', async () => {
    mockMaybeSingle
      .mockResolvedValueOnce({ data: null })
      .mockResolvedValueOnce({ data: { id: 'existing-user' } });

    const request = new Request('http://localhost/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validPayload),
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.error).toBe('document_number');
    expect(mockSignUp).not.toHaveBeenCalled();
  });

  it('retorna 409 si email ya existe (signUp error)', async () => {
    mockSignUp.mockResolvedValue({
      data: null,
      error: { message: 'User already registered' },
    });

    const request = new Request('http://localhost/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validPayload),
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.error).toBe('email');
  });

  it('retorna 409 si "Database error saving new user" y re-verifica email', async () => {
    mockSignUp.mockResolvedValue({
      data: null,
      error: { message: 'Database error saving new user' },
    });

    mockMaybeSingle
      .mockResolvedValueOnce({ data: null })
      .mockResolvedValueOnce({ data: null })
      .mockResolvedValueOnce({ data: { id: 'existing-user' } });

    const request = new Request('http://localhost/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validPayload),
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.error).toBe('email');
  });

  it('retorna 409 si "Database error saving new user" y re-verifica doc', async () => {
    mockSignUp.mockResolvedValue({
      data: null,
      error: { message: 'Database error saving new user' },
    });

    mockMaybeSingle
      .mockResolvedValueOnce({ data: null })
      .mockResolvedValueOnce({ data: null })
      .mockResolvedValueOnce({ data: null })
      .mockResolvedValueOnce({ data: { id: 'existing-user' } });

    const request = new Request('http://localhost/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validPayload),
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.error).toBe('document_number');
  });

  it('retorna 500 si signUp error generico', async () => {
    const errorMsg = 'Some random internal error';
    mockSignUp.mockResolvedValue({
      data: null,
      error: { message: errorMsg },
    });

    const request = new Request('http://localhost/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validPayload),
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toBe('unknown');
    expect(body.message).toBe(errorMsg);
  });

  it('retorna 409 si identities vacio', async () => {
    mockSignUp.mockResolvedValue({
      data: { user: { id: 'user-1', identities: [] } },
      error: null,
    });

    const request = new Request('http://localhost/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validPayload),
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.error).toBe('email');
  });

  it('retorna 400 si payload invalido', async () => {
    const request = new Request('http://localhost/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'not-json',
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });
});
