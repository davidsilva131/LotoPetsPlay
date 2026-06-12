import { InvalidDocumentNumberError } from '../errors/InvalidDocumentNumberError';

type DocumentType = 'CC' | 'TI' | 'CE' | 'PASSPORT';

const MIN_LENGTHS: Record<DocumentType, number> = {
  CC: 4,
  TI: 4,
  CE: 4,
  PASSPORT: 6,
};

export class DocumentNumber {
  private constructor(
    readonly value: string,
    readonly type: DocumentType,
  ) {}

  static of(value: string, type: DocumentType): DocumentNumber {
    const normalized = value.trim().toUpperCase();
    const minLength = MIN_LENGTHS[type];

    if (normalized.length < minLength) {
      throw new InvalidDocumentNumberError(value, type);
    }

    return new DocumentNumber(normalized, type);
  }

  equals(other: DocumentNumber): boolean {
    return this.value === other.value && this.type === other.type;
  }
}
