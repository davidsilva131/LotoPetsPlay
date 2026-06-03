'use client';

import { useEffect, useRef, useState, useCallback, useMemo } from 'react';

import { ANIMALS, type Animal } from '@/lib/data/animals';
import Image from 'next/image';
import myLoader from '@/lib/image-loader';

interface AnimalRouletteProps {
  onResult?: (animal: Animal) => void;
  isSpinning?: boolean;
  targetAnimal?: Animal | null;
}

const GAP = 12;
const ITEM_SIZE = 152;
const TOTAL_ITEM_WIDTH = ITEM_SIZE + GAP;

export function AnimalRoulette({
  onResult,
  isSpinning = false,
  targetAnimal,
}: AnimalRouletteProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number | null>(null);
  const hasSpunRef = useRef(false);
  const offsetRef = useRef(ANIMALS.length * TOTAL_ITEM_WIDTH * 3);
  const containerWidthRef = useRef(0);
  const [isReady, setIsReady] = useState(false);

  const findTargetIndex = useCallback((animal: Animal): number => {
    return ANIMALS.findIndex((a) => a.number === animal.number);
  }, []);

  const items = useMemo(() => Array(10).fill(ANIMALS).flat(), []);
  const initialOffset = ANIMALS.length * TOTAL_ITEM_WIDTH * 3;

  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current?.parentElement) {
        containerWidthRef.current = containerRef.current.parentElement.clientWidth;
      }
    };
    updateWidth();
    queueMicrotask(() => setIsReady(true));
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  useEffect(() => {
    if (!isSpinning) return;

    const container = containerRef.current;
    if (!container) return;

    let containerWidth = containerWidthRef.current;
    if (containerWidth === 0) {
      containerWidth = container.parentElement?.clientWidth || window.innerWidth;
      containerWidthRef.current = containerWidth;
    }

    hasSpunRef.current = true;
    const startOffset = offsetRef.current;
    const centerPosition = containerWidth / 2;
    const totalAnimalsWidth = ANIMALS.length * TOTAL_ITEM_WIDTH;
    const fullRotations = 3 + Math.floor(Math.random() * 2);

    let targetOffset: number;

    if (targetAnimal) {
      const targetIndex = findTargetIndex(targetAnimal);
      const currentCopy = Math.floor(startOffset / totalAnimalsWidth);
      const targetCopyIndex = currentCopy + fullRotations;
      const targetPositionInArray = targetCopyIndex * ANIMALS.length + targetIndex;
      const targetItemPosition = targetPositionInArray * TOTAL_ITEM_WIDTH;
      targetOffset = targetItemPosition - centerPosition + ITEM_SIZE / 2;
    } else {
      const spinDistance = 8000 + Math.random() * 2000;
      targetOffset = startOffset + spinDistance;
    }

    const spinDistance = targetOffset - startOffset;
    const duration = 8000;
    const startTime = performance.now();

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeOutCubic = 1 - Math.pow(1 - progress, 3);
      const newOffset = startOffset + spinDistance * easeOutCubic;

      offsetRef.current = newOffset;
      container.style.transform = `translateX(${-newOffset}px)`;

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        hasSpunRef.current = false;
        const finalOffset = newOffset;

        if (targetAnimal) {
          onResult?.(targetAnimal);
        } else {
          const absolutePositionAtCenter = finalOffset + centerPosition - ITEM_SIZE / 2;
          const itemIndex = Math.round(absolutePositionAtCenter / TOTAL_ITEM_WIDTH);
          const actualIndex = ((itemIndex % ANIMALS.length) + ANIMALS.length) % ANIMALS.length;
          onResult?.(ANIMALS[actualIndex]);
        }

        if (finalOffset > totalAnimalsWidth * 8) {
          const norm = (finalOffset % totalAnimalsWidth) + totalAnimalsWidth * 3;
          offsetRef.current = norm;
          container.style.transform = `translateX(${-norm}px)`;
        }
      }
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isSpinning, targetAnimal, findTargetIndex, onResult]);

  if (!isReady) {
    return (
      <div className="relative w-full overflow-hidden py-6">
        <div className="h-38" />
      </div>
    );
  }

  return (
    <div className="relative w-full overflow-hidden py-6">
      <div className="absolute top-0 left-1/2 transform -translate-x-1/2 z-20">
        <div className="w-0 h-0 border-l-15 border-l-transparent border-r-15 border-r-transparent border-t-20 border-t-red-500 drop-shadow-lg"></div>
      </div>

      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 z-20">
        <div className="w-0 h-0 border-l-15 border-l-transparent border-r-15 border-r-transparent border-b-20 border-b-red-500 drop-shadow-lg"></div>
      </div>

      <div
        ref={containerRef}
        className="flex gap-3"
        style={{ transform: `translateX(${-initialOffset}px)` }}
      >
        {items.map((animal, index) => (
          <div
            key={`${animal.number}-${index}`}
            className="shrink-0 relative"
            style={{ width: ITEM_SIZE, height: ITEM_SIZE }}
          >
            <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full">
              <defs>
                <linearGradient id={`grad-${index}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="rgba(131, 24, 67, 0.4)" />
                  <stop offset="100%" stopColor="rgba(88, 28, 135, 0.4)" />
                </linearGradient>
              </defs>
              <polygon
                points="50 1 95 25 95 75 50 99 5 75 5 25"
                fill={`url(#grad-${index})`}
                stroke="rgba(236, 72, 153, 0.5)"
                strokeWidth="2"
              />
            </svg>

            <div className="relative z-10 flex items-center justify-center w-full h-full">
              <div className="transform group-hover:scale-110 transition-transform w-24 h-24 relative">
                <Image
                  loader={myLoader}
                  src={animal.image}
                  alt={animal.name}
                  width={96}
                  height={96}
                  className="absolute inset-0 w-full h-full object-contain"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="absolute left-0 top-0 bottom-0 w-24 bg-linear-to-r from-[#0a0a0f] to-transparent pointer-events-none z-10"></div>
      <div className="absolute right-0 top-0 bottom-0 w-24 bg-linear-to-l from-[#0a0a0f] to-transparent pointer-events-none z-10"></div>
    </div>
  );
}
