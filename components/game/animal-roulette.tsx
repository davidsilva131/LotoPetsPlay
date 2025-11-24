'use client'

import { useEffect, useRef, useState } from 'react'
import { ANIMALS, type Animal } from '@/lib/data/animals'

interface AnimalRouletteProps {
  onResult?: (animal: Animal) => void
  isSpinning?: boolean
}

const ITEM_WIDTH = 160 // ancho de cada item + gap
const GAP = 12 // gap entre items (gap-3 = 0.75rem = 12px)
const TOTAL_ITEM_WIDTH = 152 + GAP // ancho del item (w-38 = 152px) + gap

export function AnimalRoulette({ onResult, isSpinning = false }: AnimalRouletteProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [items, setItems] = useState<Animal[]>([])
  const [offset, setOffset] = useState(0)
  const animationRef = useRef<number | null>(null)

  // Duplicar items para efecto infinito
  useEffect(() => {
    const duplicatedItems = [...ANIMALS, ...ANIMALS, ...ANIMALS, ...ANIMALS]
    setItems(duplicatedItems)
    // Iniciar en el medio para evitar problemas de borde
    setOffset(ANIMALS.length * TOTAL_ITEM_WIDTH)
  }, [])

  useEffect(() => {
    if (isSpinning) {
      let startOffset = offset
      const spinDistance = 8000 + Math.random() * 2000
      const targetOffset = startOffset + spinDistance
      const duration = 8000 // 8 segundos
      const startTime = performance.now()

      const animate = (currentTime: number) => {
        const elapsed = currentTime - startTime
        const progress = Math.min(elapsed / duration, 1)
        
        // Easing function mejorado (ease-in-out más suave)
        const easeInOutCubic = progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2
        
        const newOffset = startOffset + spinDistance * easeInOutCubic
        setOffset(newOffset)

        if (progress < 1) {
          animationRef.current = requestAnimationFrame(animate)
        } else {
          // Calcular el animal ganador basado en la posición central
          if (containerRef.current) {
            const containerWidth = containerRef.current.parentElement?.clientWidth || window.innerWidth
            const centerPosition = containerWidth / 2
            
            // El offset representa cuánto se ha desplazado la ruleta hacia la izquierda
            // Para encontrar el item en el centro: offset + posición del centro - medio item para centrar
            const absolutePositionAtCenter = newOffset + centerPosition - (TOTAL_ITEM_WIDTH / 2)
            
            // Calcular el índice considerando el ancho total de cada item (incluyendo gap)
            const itemIndex = Math.round(absolutePositionAtCenter / TOTAL_ITEM_WIDTH)
            
            // Obtener el índice real del animal (módulo del array de animales)
            const actualIndex = itemIndex % ANIMALS.length
            
            console.log('🎯 Debug Ganador:', {
              newOffset: newOffset.toFixed(2),
              containerWidth,
              centerPosition,
              absolutePositionAtCenter: absolutePositionAtCenter.toFixed(2),
              itemIndex,
              actualIndex,
              'Animal ganador': ANIMALS[actualIndex].name,
              'Número': ANIMALS[actualIndex].number
            })
            
            // Resetear el offset para evitar que crezca infinitamente
            // Usamos módulo para mantenerlo en un rango manejable
            const totalAnimalsWidth = ANIMALS.length * TOTAL_ITEM_WIDTH
            const normalizedOffset = newOffset % totalAnimalsWidth
            setOffset(normalizedOffset)
            
            onResult?.(ANIMALS[actualIndex])
          }
        }
      }

      animationRef.current = requestAnimationFrame(animate)

      return () => {
        if (animationRef.current) {
          cancelAnimationFrame(animationRef.current)
        }
      }
    }
  }, [isSpinning])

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
                  <div className="text-4xl transform group-hover:scale-110 transition-transform">
                    {animal.icon}
                  </div>
                </div>
              </div>

              {/* Nombre y número */}
              <div className="text-center mt-1">
                <div className="text-white font-bold text-base">{animal.name}</div>
                <div className="text-gray-400 text-xs">{animal.number}</div>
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
