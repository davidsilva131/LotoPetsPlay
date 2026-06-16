import { Email } from '../value-objects/Email';
import { Currency } from '../value-objects/Currency';
import { InvalidDisplayNameError } from '../errors/InvalidDisplayNameError';
import { InvalidDocumentNumberError } from '../errors/InvalidDocumentNumberError';
import { InsufficientBalanceError } from '../errors/InsufficientBalanceError';
import type { User } from '../entities/User';

interface UserEntityData {
  id: string;
  email: string;
  displayName: string;
  balance: number;
  balanceCurrency: 'USD' | 'VES';
  balanceVes?: number;
  documentType: string;
  documentNumber: string;
  createdAt: Date;
  username?: string;
  phoneNumber?: string;
  isOnline?: boolean;
  profileImage?: string;
  avatar_url?: string;
}

interface PersistenceData {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  documentType: string;
  documentNumber: string;
  createdAt: Date;
  balance?: number;
  balance_ves?: number;
  username?: string;
  isOnline?: boolean;
  profileImage?: string;
  avatar_url?: string;
}

export class UserEntity {
  private constructor(
    readonly id: string,
    readonly email: Email,
    readonly displayName: string,
    readonly balance: Currency,
    readonly documentType: string,
    readonly documentNumber: string,
    readonly createdAt: Date,
    readonly balanceVes?: number,
    readonly username?: string,
    readonly phoneNumber?: string,
    readonly isOnline?: boolean,
    readonly profileImage?: string,
    readonly avatar_url?: string,
  ) {}

  static of(data: UserEntityData): UserEntity {
    if (data.displayName.length < 2) {
      throw new InvalidDisplayNameError(data.displayName);
    }

    if (data.documentNumber.length < 4) {
      throw new InvalidDocumentNumberError(data.documentNumber, data.documentType);
    }

    return new UserEntity(
      data.id,
      Email.parse(data.email),
      data.displayName,
      Currency.of(data.balance, data.balanceCurrency),
      data.documentType,
      data.documentNumber,
      data.createdAt,
      data.balanceVes,
      data.username,
      data.phoneNumber,
      data.isOnline,
      data.profileImage,
      data.avatar_url,
    );
  }

  static fromPersistence(data: PersistenceData): UserEntity {
    const displayName = `${data.firstName} ${data.lastName}`;

    return UserEntity.of({
      id: data.id,
      email: data.email,
      displayName,
      balance: data.balance ?? 0,
      balanceCurrency: 'USD',
      balanceVes: data.balance_ves ?? 0,
      documentType: data.documentType,
      documentNumber: data.documentNumber,
      createdAt: data.createdAt,
      username: data.username,
      phoneNumber: data.phoneNumber,
      isOnline: data.isOnline,
      profileImage: data.profileImage,
      avatar_url: data.avatar_url,
    });
  }

  canPlaceBet(amount: Currency): boolean {
    return this.balance.amount >= amount.amount && this.balance.code === amount.code;
  }

  deductBetAmount(amount: Currency): UserEntity {
    if (!this.canPlaceBet(amount)) {
      throw new InsufficientBalanceError();
    }

    return new UserEntity(
      this.id,
      this.email,
      this.displayName,
      this.balance.subtract(amount),
      this.documentType,
      this.documentNumber,
      this.createdAt,
      this.balanceVes,
      this.username,
      this.phoneNumber,
      this.isOnline,
      this.profileImage,
      this.avatar_url,
    );
  }

  toInterface(): User {
    return {
      id: this.id,
      email: this.email.toString(),
      firstName: this.displayName.split(' ')[0] ?? '',
      lastName: this.displayName.split(' ').slice(1).join(' '),
      phoneNumber: this.phoneNumber ?? '',
      documentType: this.documentType,
      documentNumber: this.documentNumber,
      createdAt: this.createdAt,
      username: this.username,
      isOnline: this.isOnline,
      balance: this.balance.amount,
      balance_ves: this.balanceVes,
      profileImage: this.profileImage,
      avatar_url: this.avatar_url,
    };
  }
}
