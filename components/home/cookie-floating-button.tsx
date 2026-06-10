'use client';

import { useState } from 'react';
import { Cookie } from 'lucide-react';
import { useCookieConsentStore } from '@/lib/store/cookie-consent-store';
import { Button } from '@/components/ui/button';
import { CookieConsentWarning } from './cookie-consent-warning';

export function CookieConsentFloatingButton() {
  const consent = useCookieConsentStore((state) => state.consent);
  const setConsent = useCookieConsentStore((state) => state.setConsent);
  const [isWarningOpen, setIsWarningOpen] = useState(false);

  if (consent === null) return null;

  return (
    <>
      <div className="group fixed bottom-4 right-4 z-30">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsWarningOpen(true)}
          aria-label="Configuración de cookies"
          className="bg-[#1a1a2e]/80 backdrop-blur-md border border-white/10 text-white hover:bg-[#1a1a2e] hover:text-amber-400 size-11 rounded-full shadow-lg"
        >
          <Cookie className="size-5" aria-hidden="true" />
        </Button>
        <span className="pointer-events-none absolute right-full top-1/2 -translate-y-1/2 mr-2 whitespace-nowrap rounded-md bg-[#1a1a2e] px-3 py-1.5 text-xs text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 border border-white/10">
          Configuración de cookies
        </span>
      </div>

      <CookieConsentWarning
        isOpen={isWarningOpen}
        onClose={() => setIsWarningOpen(false)}
        onAccept={() => {
          setConsent('accepted');
          setIsWarningOpen(false);
        }}
        onReject={() => {
          setConsent('rejected');
          setIsWarningOpen(false);
        }}
      />
    </>
  );
}
