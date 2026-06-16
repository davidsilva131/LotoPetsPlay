import { DomainError } from './DomainError';

export class InvalidDocumentNumberError extends DomainError {
  readonly code = 'INVALID_DOCUMENT_NUMBER' as const;
  readonly value: string;
  readonly type: string;

  constructor(value: string, type: string) {
    super(`Número de documento inválido para ${type}: longitud ${value.length} (mínimo 4)`);
    this.name = 'InvalidDocumentNumberError';
    this.value = value;
    this.type = type;
  }
}
