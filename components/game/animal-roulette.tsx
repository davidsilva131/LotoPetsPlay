'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { ANIMALS, type Animal } from '@/lib/data/animals'

interface AnimalRouletteProps {
  onResult?: (animal: Animal) => void
  isSpinning?: boolean
  targetAnimal?: Animal | null // Animal al que debe llegar la ruleta
}

const ITEM_WIDTH = 160 // ancho de cada item + gap
const GAP = 12 // gap entre items (gap-3 = 0.75rem = 12px)
const TOTAL_ITEM_WIDTH = 152 + GAP // ancho del item (w-38 = 152px) + gap

export function AnimalRoulette({ onResult, isSpinning = false, targetAnimal }: AnimalRouletteProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [items, setItems] = useState<Animal[]>([])
  const [offset, setOffset] = useState(0)
  const animationRef = useRef<number | null>(null)
  const hasSpunRef = useRef(false) // Para evitar múltiples spins

  // Función para encontrar el índice del animal objetivo
  const findTargetIndex = useCallback((animal: Animal): number => {
    return ANIMALS.findIndex(a => a.number === animal.number)
  }, [])

  // Duplicar items para efecto infinito
  useEffect(() => {
    const duplicatedItems = [...ANIMALS, ...ANIMALS, ...ANIMALS, ...ANIMALS]
    setItems(duplicatedItems)
    // Iniciar en el medio para evitar problemas de borde
    setOffset(ANIMALS.length * TOTAL_ITEM_WIDTH)
  }, [])

  useEffect(() => {
    if (isSpinning && !hasSpunRef.current) {
      hasSpunRef.current = true
      const startOffset = offset
      
      // Obtener dimensiones del contenedor
      const containerWidth = containerRef.current?.parentElement?.clientWidth || window.innerWidth
      const centerPosition = containerWidth / 2
      const totalAnimalsWidth = ANIMALS.length * TOTAL_ITEM_WIDTH
      const fullRotations = 3 + Math.floor(Math.random() * 2) // 3-4 vueltas completas
      
      let targetOffset: number
      
      if (targetAnimal) {
        // Obtener el índice del animal objetivo en el array ANIMALS
        const targetIndex = findTargetIndex(targetAnimal)
        
        // Calcular el offset final para que el animal objetivo esté centrado
        // Usamos la tercera copia del array para asegurar espacio
        const targetCopyIndex = 2
        const targetPositionInArray = (targetCopyIndex * ANIMALS.length) + targetIndex
        
        // El offset necesario para centrar ese item
        const targetItemPosition = targetPositionInArray * TOTAL_ITEM_WIDTH
        const finalOffset = targetItemPosition - centerPosition + (TOTAL_ITEM_WIDTH / 2)
        
        // Agregar vueltas completas
        const minSpinDistance = fullRotations * totalAnimalsWidth
        
        // Calcular ajuste para llegar exactamente al animal objetivo
        const currentNormalizedOffset = ((startOffset % totalAnimalsWidth) + totalAnimalsWidth) % totalAnimalsWidth
        const targetNormalizedOffset = ((finalOffset % totalAnimalsWidth) + totalAnimalsWidth) % totalAnimalsWidth
        let adjustment = targetNormalizedOffset - currentNormalizedOffset
        
        // Asegurar que siempre giremos hacia adelante
        if (adjustment < 0) {
          adjustment += totalAnimalsWidth
        }
        
        targetOffset = startOffset + minSpinDistance + adjustment
        
        console.log('🎯 Calculando spin hacia:', {
          targetAnimal: targetAnimal.name,
          targetNumber: targetAnimal.number,
          targetIndex,
          startOffset: startOffset.toFixed(2),
          targetOffset: targetOffset.toFixed(2)
        })
      } else {
        // Sin animal objetivo: spin aleatorio
        const spinDistance = 8000 + Math.random() * 2000
        targetOffset = startOffset + spinDistance
      }
      
      const spinDistance = targetOffset - startOffset
      const duration = 8000 // 8 segundos
      const startTime = performance.now()

      const animate = (currentTime: number) => {
        const elapsed = currentTime - startTime
        const progress = Math.min(elapsed / duration, 1)
        
        // Easing function (ease-out cubic para desacelerar suavemente)
        const easeOutCubic = 1 - Math.pow(1 - progress, 3)
        
        const newOffset = startOffset + spinDistance * easeOutCubic
        setOffset(newOffset)

        if (progress < 1) {
          animationRef.current = requestAnimationFrame(animate)
        } else {
          // Spin completado
          if (targetAnimal) {
            console.log('🎯 ¡Spin completado! Animal ganador:', targetAnimal.name)
            onResult?.(targetAnimal)
          } else {
            // Calcular el animal basado en la posición final
            const absolutePositionAtCenter = newOffset + centerPosition - (TOTAL_ITEM_WIDTH / 2)
            const itemIndex = Math.round(absolutePositionAtCenter / TOTAL_ITEM_WIDTH)
            const actualIndex = ((itemIndex % ANIMALS.length) + ANIMALS.length) % ANIMALS.length
            onResult?.(ANIMALS[actualIndex])
          }
          
          // Normalizar el offset
          const normalizedOffset = ((newOffset % totalAnimalsWidth) + totalAnimalsWidth) % totalAnimalsWidth
          setOffset(normalizedOffset)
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
