'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import Image from 'next/image'
import { ANIMALS, type Animal } from '@/lib/data/animals'

interface AnimalRouletteProps {
  onResult?: (animal: Animal) => void
  isSpinning?: boolean
  targetAnimal?: Animal | null
}

const GAP = 12
const TOTAL_ITEM_WIDTH = 152 + GAP // w-38 = 152px + gap

export function AnimalRoulette({ onResult, isSpinning = false, targetAnimal }: AnimalRouletteProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [items, setItems] = useState<Animal[]>([])
  const [offset, setOffset] = useState(0)
  const animationRef = useRef<number | null>(null)
  const hasSpunRef = useRef(false)
  const offsetRef = useRef(0) // Ref para rastrear el offset sin causar re-renders

  const findTargetIndex = useCallback((animal: Animal): number => {
    return ANIMALS.findIndex(a => a.number === animal.number)
  }, [])

  // Crear array con muchas copias para evitar que se acaben los items
  useEffect(() => {
    // 10 copias asegura que nunca se queden sin items visibles
    const duplicatedItems = Array(10).fill(ANIMALS).flat()
    setItems(duplicatedItems)
    // Iniciar en una posición segura en el medio
    const initialOffset = ANIMALS.length * TOTAL_ITEM_WIDTH * 3
    setOffset(initialOffset)
    offsetRef.current = initialOffset
  }, [])

  useEffect(() => {
    if (isSpinning && !hasSpunRef.current) {
      hasSpunRef.current = true
      const startOffset = offsetRef.current
      
      const containerWidth = containerRef.current?.parentElement?.clientWidth || window.innerWidth
      const centerPosition = containerWidth / 2
      const totalAnimalsWidth = ANIMALS.length * TOTAL_ITEM_WIDTH
      const fullRotations = 3 + Math.floor(Math.random() * 2)
      
      let targetOffset: number
      
      if (targetAnimal) {
        const targetIndex = findTargetIndex(targetAnimal)
        
        // Usar una copia que esté adelante de la posición actual
        const currentCopy = Math.floor(startOffset / totalAnimalsWidth)
        const targetCopyIndex = currentCopy + fullRotations
        const targetPositionInArray = (targetCopyIndex * ANIMALS.length) + targetIndex
        
        const targetItemPosition = targetPositionInArray * TOTAL_ITEM_WIDTH
        targetOffset = targetItemPosition - centerPosition + (TOTAL_ITEM_WIDTH / 2)
        
        console.log('🎯 Calculando spin hacia:', {
          targetAnimal: targetAnimal.name,
          targetNumber: targetAnimal.number,
          startOffset: startOffset.toFixed(2),
          targetOffset: targetOffset.toFixed(2)
        })
      } else {
        const spinDistance = 8000 + Math.random() * 2000
        targetOffset = startOffset + spinDistance
      }
      
      const spinDistance = targetOffset - startOffset
      const duration = 8000
      const startTime = performance.now()

      const animate = (currentTime: number) => {
        const elapsed = currentTime - startTime
        const progress = Math.min(elapsed / duration, 1)
        
        const easeOutCubic = 1 - Math.pow(1 - progress, 3)
        
        const newOffset = startOffset + spinDistance * easeOutCubic
        setOffset(newOffset)
        offsetRef.current = newOffset

        if (progress < 1) {
          animationRef.current = requestAnimationFrame(animate)
        } else {
          // Spin completado
          if (targetAnimal) {
            console.log('🎯 ¡Spin completado! Animal ganador:', targetAnimal.name)
            onResult?.(targetAnimal)
          } else {
            const absolutePositionAtCenter = newOffset + centerPosition - (TOTAL_ITEM_WIDTH / 2)
            const itemIndex = Math.round(absolutePositionAtCenter / TOTAL_ITEM_WIDTH)
            const actualIndex = ((itemIndex % ANIMALS.length) + ANIMALS.length) % ANIMALS.length
            onResult?.(ANIMALS[actualIndex])
          }
          
          // Normalizar si el offset es muy grande
          if (newOffset > totalAnimalsWidth * 8) {
            setTimeout(() => {
              const normalizedOffset = (newOffset % totalAnimalsWidth) + (totalAnimalsWidth * 3)
              setOffset(normalizedOffset)
              offsetRef.current = normalizedOffset
            }, 100)
          }
        }
      }

      animationRef.current = requestAnimationFrame(animate)
    }
    
    if (!isSpinning) {
      hasSpunRef.current = false
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [isSpinning, targetAnimal, findTargetIndex, onResult])

  return (
    <div className="relative w-full overflow-hidden py-6">
      {/* Indicador superior - triángulo */}
      <div className="absolute top-0 left-1/2 transform -translate-x-1/2 z-20">
        <div className="w-0 h-0 border-l-15 border-l-transparent border-r-15 border-r-transparent border-t-20 border-t-red-500 drop-shadow-lg"></div>
      </div>

      {/* Indicador inferior - triángulo */}
      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 z-20">
        <div className="w-0 h-0 border-l-15 border-l-transparent border-r-15 border-r-transparent border-b-20 border-b-red-500 drop-shadow-lg"></div>
      </div>

      {/* Contenedor de items */}
      <div 
        ref={containerRef}
        className="flex gap-3"
        style={{ 
          transform: `translate3d(-${offset}px, 0, 0)`,
          backfaceVisibility: 'hidden',
          perspective: '1000px',
          WebkitFontSmoothing: 'antialiased'
        }}
      >
        {items.map((animal, index) => (
          <div
            key={`${animal.number}-${index}`}
            className="shrink-0 w-38"
          >
            <div className="relative group">
              {/* Hexágono de fondo */}
              <div className="relative h-38 flex items-center justify-center">
                <svg
                  viewBox="0 0 100 100"
                  className="absolute inset-0 w-full h-full drop-shadow-xl"
                >
                  <polygon
                    points="50 1 95 25 95 75 50 99 5 75 5 25"
                    className="fill-gradient-to-br from-pink-900/40 to-purple-900/40 stroke-pink-500/50"
                    strokeWidth="2"
                  />
                </svg>

                {/* Contenido */}
                <div className="relative z-10 flex flex-col items-center justify-center gap-1">
                  <div className="transform group-hover:scale-110 transition-transform w-24 h-24 relative">
                    <Image
                      src={encodeURI(animal.image)}
                      alt={animal.name}
                      fill
                      className="object-contain drop-shadow-lg"
                      sizes="96px"
                    />
                  </div>
                </div>
              </div>


            </div>
          </div>
        ))}
      </div>

      {/* Gradientes laterales para efecto fade */}
      <div className="absolute left-0 top-0 bottom-0 w-24 bg-linear-to-r from-[#0a0a0f] to-transparent pointer-events-none z-10"></div>
      <div className="absolute right-0 top-0 bottom-0 w-24 bg-linear-to-l from-[#0a0a0f] to-transparent pointer-events-none z-10"></div>
    </div>
  )
}
