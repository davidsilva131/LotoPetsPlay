'use client';

import { useEffect, useState, useMemo } from 'react';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { Animal } from '@/lib/data/animals';
import Image from 'next/image';
import myLoader from '@/lib/image-loader';

interface WinnerModalProps {
  isOpen: boolean;
  onClose: () => void;
  winningAnimal: Animal | null;
  roundNumber?: number;
}

interface ConfettiPiece {
  left: string;
  delay: string;
  duration: string;
  emoji: string;
}

function generateConfetti(): ConfettiPiece[] {
  const emojis = ['🎊', '🎉', '✨', '⭐', '🌟'];
  return Array.from({ length: 20 }, () => ({
    left: `${Math.random() * 100}%`,
    delay: `${Math.random() * 2}s`,
    duration: `${2 + Math.random() * 2}s`,
    emoji: emojis[Math.floor(Math.random() * emojis.length)],
  }));
}

export function WinnerModal({ isOpen, onClose, winningAnimal }: WinnerModalProps) {
  const [showConfetti, setShowConfetti] = useState(false);
  const confettiPieces = useMemo(() => generateConfetti(), []);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (isOpen && winningAnimal) {
      setShowConfetti(true);
      const timer = setTimeout(() => {
        onClose();
      }, 8000);
      return () => clearTimeout(timer);
    }
  }, [isOpen, winningAnimal, onClose]);
  /* eslint-enable react-hooks/set-state-in-effect */

  if (!winningAnimal) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-linear-to-br from-purple-900 via-purple-800 to-pink-900 border-2 border-yellow-500/50 max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl text-yellow-400 font-bold">
            🎉 ¡Resultado de la Ronda! 🎉
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center py-6">
          {/* Confetti effect */}
          {showConfetti && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {confettiPieces.map((piece, i) => (
                <div
                  key={i}
                  className="absolute animate-confetti"
                  style={{
                    left: piece.left,
                    animationDelay: piece.delay,
                    animationDuration: piece.duration,
                  }}
                >
                  {piece.emoji}
                </div>
              ))}
            </div>
          )}

          {/* Animal ganador */}
          <div className="relative">
            {/* Glow effect */}
            <div className="absolute inset-0 bg-yellow-500/30 rounded-full blur-3xl animate-pulse" />

            {/* Animal icon */}
            <div className="relative w-40 h-40 animate-bounce-slow">
              <Image
                loader={myLoader}
                src={winningAnimal.image}
                alt={winningAnimal.name}
                width={160}
                height={160}
                className="absolute inset-0 w-full h-full object-contain"
              />
            </div>
          </div>

          {/* Mensaje */}
          <div className="mt-6 text-center">
            <p className="text-gray-300 text-sm">¡La próxima ronda comenzará pronto!</p>
          </div>

          {/* Botón cerrar */}
          <button
            onClick={onClose}
            className="mt-6 px-8 py-2 bg-linear-to-r from-yellow-500 to-orange-500 text-black font-bold rounded-full hover:from-yellow-400 hover:to-orange-400 transition-all transform hover:scale-105"
          >
            Continuar
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
