import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type CookieConsent = 'accepted' | 'rejected' | null;

interface CookieConsentState {
  consent: CookieConsent;
  setConsent: (consent: 'accepted' | 'rejected') => void;
}

export const useCookieConsentStore = create<CookieConsentState>()(
  persist(
    (set) => ({
      consent: null,
      setConsent: (consent) => set({ consent }),
    }),
    {
      name: 'cookie-consent',
    },
  ),
);
