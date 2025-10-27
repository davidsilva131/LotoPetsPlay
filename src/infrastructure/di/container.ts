import {
  UserStatsRepository,
  WinnerRepository,
  SocialNetworkRepository,
} from '@/infrastructure/repositories'

import {
  GetUserStatsUseCase,
  GetLatestWinnersUseCase,
  GetSocialNetworksUseCase,
} from '@/application/use-cases'

// Repositories
const userStatsRepository = new UserStatsRepository()
const winnerRepository = new WinnerRepository()
const socialNetworkRepository = new SocialNetworkRepository()

// Use Cases
export const getUserStatsUseCase = new GetUserStatsUseCase(userStatsRepository)
export const getLatestWinnersUseCase = new GetLatestWinnersUseCase(winnerRepository)
export const getSocialNetworksUseCase = new GetSocialNetworksUseCase(socialNetworkRepository)
