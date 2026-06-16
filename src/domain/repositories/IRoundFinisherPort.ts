export interface IRoundFinisherPort {
  checkAndFinishRound(): Promise<void>;
}
