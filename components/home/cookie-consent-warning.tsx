'use client';

import { Cookie } from 'lucide-react';
import { Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onAccept: () => void;
  onReject: () => void;
}

export function CookieConsentWarning({ isOpen, onClose, onAccept, onReject }: Props) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="bg-[#1a1a2e]/95 border-white/10 text-white backdrop-blur-md"
    >
      <ModalHeader>
        <div className="flex items-center gap-3">
          <Cookie className="size-6 text-yellow-sun" aria-hidden="true" />
          <ModalTitle className="text-white">Cookies requeridas</ModalTitle>
        </div>
      </ModalHeader>
      <ModalBody>
        <p className="text-sm text-white/80 leading-relaxed">
          Las cookies son obligatorias para el funcionamiento seguro de Loto Pets Play. Son
          necesarias para mantener tu sesión autenticada, proteger tu cuenta de accesos no
          autorizados y garantizar la integridad de las apuestas. Sin cookies, no podemos permitirte
          iniciar sesión ni registrarte.
        </p>
      </ModalBody>
      <ModalFooter>
        <Button
          variant="outline"
          onClick={onReject}
          className={cn(
            'bg-transparent border-white/30 text-white',
            'hover:bg-red-passion/20 hover:border-red-passion hover:text-white',
          )}
        >
          Rechazar Cookies
        </Button>
        <Button
          onClick={onAccept}
          className="bg-yellow-sun text-black hover:bg-orange-fire hover:text-black"
        >
          Aceptar Cookies
        </Button>
      </ModalFooter>
    </Modal>
  );
}
