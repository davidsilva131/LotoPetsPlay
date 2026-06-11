'use client';

import { Cookie } from 'lucide-react';
import { useCookieConsentStore } from '@/lib/store/cookie-consent-store';
import { Button } from '@/components/ui/button';

export function CookieConsentBanner() {
  const consent = useCookieConsentStore((state) => state.consent);
  const setConsent = useCookieConsentStore((state) => state.setConsent);

  if (consent !== null) return null;

  return (
    <div
      role="region"
      aria-label="Aviso de cookies"
      className="fixed bottom-0 inset-x-0 z-40 bg-[#1a1a2e]/95 backdrop-blur-md border-t border-white/10 animate-in slide-in-from-bottom duration-300"
    >
      <div className="max-w-7xl mx-auto px-4 py-4 sm:py-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="flex items-start gap-3 flex-1">
          <Cookie className="size-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm text-white/90 leading-relaxed">
            Utilizamos cookies para mantener tu sesión segura y proteger tu cuenta. Sin ellas, no es
            posible iniciar sesión ni realizar apuestas. Puedes aceptar o rechazar, pero el uso de
            la plataforma requiere cookies.{' '}
            <a href="#" className="underline text-white hover:text-amber-400 transition-colors">
              Política de cookies
            </a>
          </p>
        </div>
        <div className="flex gap-2 shrink-0 self-end sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setConsent('rejected')}
            className="bg-transparent border-white/30 text-white hover:bg-white/10 hover:text-white"
          >
            Rechazar
          </Button>
          <Button
            size="sm"
            onClick={() => setConsent('accepted')}
            className="bg-yellow-sun text-black hover:bg-orange-fire hover:text-black"
          >
            Aceptar
          </Button>
        </div>
      </div>
    </div>
  );
}
