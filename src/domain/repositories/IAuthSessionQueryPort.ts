export interface IAuthSessionQueryPort {
  getAccessToken(): Promise<string | null>;
}
