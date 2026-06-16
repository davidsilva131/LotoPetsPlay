import { DomainError } from './DomainError';

export class InvalidDisplayNameError extends DomainError {
  readonly code = 'INVALID_DISPLAY_NAME' as const;
  readonly length: number;

  constructor(displayName: string) {
    super(`Nombre de usuario inválido: longitud ${displayName.length} (mínimo 2)`);
    this.name = 'InvalidDisplayNameError';
    this.length = displayName.length;
  }
}
