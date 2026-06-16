import { WeakPasswordError } from '../errors/WeakPasswordError';

const MIN_LENGTH = 8;
const HAS_UPPERCASE = /[A-Z]/;
const HAS_LOWERCASE = /[a-z]/;
const HAS_NUMBER = /[0-9]/;
const HAS_SPECIAL = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/;

export class Password {
  private constructor(
    private readonly raw?: string,
    private readonly hashedValue?: string,
  ) {}

  static fromRaw(raw: string): Password {
    const reasons: string[] = [];

    if (raw.length < MIN_LENGTH) {
      reasons.push(`longitud ${raw.length} (mínimo ${MIN_LENGTH})`);
    }
    if (!HAS_UPPERCASE.test(raw)) {
      reasons.push('falta mayúscula');
    }
    if (!HAS_LOWERCASE.test(raw)) {
      reasons.push('falta minúscula');
    }
    if (!HAS_NUMBER.test(raw)) {
      reasons.push('falta número');
    }
    if (!HAS_SPECIAL.test(raw)) {
      reasons.push('falta carácter especial');
    }

    if (reasons.length > 0) {
      throw new WeakPasswordError(reasons);
    }

    return new Password(raw);
  }

  static hashed(hash: string): Password {
    return new Password(undefined, hash);
  }

  isStrong(): boolean {
    return this.raw !== undefined;
  }

  toHash(): string | undefined {
    return this.hashedValue;
  }
}
