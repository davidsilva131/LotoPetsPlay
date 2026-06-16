import { create } from 'zustand';

interface DogbletePositionState {
  x: number;
  y: number;
  setPosition: (x: number, y: number) => void;
  resetPosition: () => void;
}

export const useDogbletePositionStore = create<DogbletePositionState>((set) => ({
  x: 0,
  y: 0,
  setPosition: (x, y) => set({ x, y }),
  resetPosition: () => set({ x: 0, y: 0 }),
}));
