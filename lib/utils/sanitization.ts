/**
 * Utilidades de sanitización para prevenir XSS y otros ataques
 */

/**
 * Sanitiza un string HTML para prevenir XSS
 */
export function sanitizeHtml(dirty: string): string {
  return dirty
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '')
    .trim();
}

/**
 * Sanitiza un string removiendo caracteres peligrosos
 */
export function sanitizeString(str: string): string {
  return str
    .trim()
    .replace(/[<>"'&]/g, '') // Remover caracteres HTML peligrosos
    .replace(/\s+/g, ' '); // Normalizar espacios
}

/**
 * Sanitiza un email
 *
 * @deprecated Solo se usaba en auth flows donde Supabase ya usa queries parametrizadas.
 * Esta función es destructiva — elimina substrings válidos como "or", "and" de emails
 * (ej: "taylor@gmail.com" → "tayl@gmail.com"). No eliminar hasta revisar otros usos.
 */
export function sanitizeEmail(email: string): string {
  return email
    .toLowerCase()
    .trim()
    .replace(/[<>"'&]/g, '');
}

/**
 * Sanitiza un número de teléfono
 */
export function sanitizePhoneNumber(phone: string): string {
  // Remover todo excepto números, +, -, (, ), espacios
  return phone.replace(/[^0-9+\-() ]/g, '').trim();
}

/**
 * Sanitiza un número de documento
 */
export function sanitizeDocumentNumber(doc: string): string {
  // Solo alfanuméricos
  return doc
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .trim();
}

/**
 * Valida y sanitiza una URL
 */
export function sanitizeUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    // Solo permitir http y https
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Previene inyección SQL básica en strings
 *
 * @deprecated Redundante con Supabase SDK (queries parametrizadas).
 * No eliminar hasta revisar otros usos fuera de auth flows.
 */
export function preventSqlInjection(input: string): string {
  const sqlPattern =
    /('|(--)|;|\*|\bOR\b|\bAND\b|\bDROP\b|\bINSERT\b|\bDELETE\b|\bUPDATE\b|\bSELECT\b)/gi;
  return input.replace(sqlPattern, '');
}

/**
 * Sanitiza un objeto completo recursivamente
 */
export function sanitizeObject<T extends Record<string, unknown>>(obj: T): T {
  const sanitized = {} as T;

  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      sanitized[key as keyof T] = sanitizeString(value) as T[keyof T];
    } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      sanitized[key as keyof T] = sanitizeObject(value as Record<string, unknown>) as T[keyof T];
    } else {
      sanitized[key as keyof T] = value as T[keyof T];
    }
  }

  return sanitized;
}
