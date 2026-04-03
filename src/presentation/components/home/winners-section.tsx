'use client'

import { useEffect, useState } from "react"
import { getLatestWinnersUseCase } from "@/infrastructure/di/container"
import type { Winner } from "@/domain/entities"

export function WinnersSectionComponent() {
  const [winners, setWinners] = useState<Winner[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadWinners = async () => {
      try {
        const data = await getLatestWinnersUseCase.execute(4)
        setWinners(data)
      } catch (error) {
        console.error('Error loading winners:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadWinners()
  }, [])

  return (
    <aside className="w-full max-w-md lg:w-1/2 lg:max-w-lg" aria-labelledby="winners-title">
      <div className="bg-transparent border-2 border-[#F2D231] rounded-lg p-6">
        <h2 id="winners-title" className="text-[#F2D231] text-2xl font-bold mb-6 text-center">
          Últimos Ganadores
        </h2>
        
        {isLoading ? (
          <div className="text-white text-center">Cargando ganadores...</div>
        ) : (
          <ul className="space-y-4">
            {winners.map((winner) => (
              <li 
                key={winner.id}
                className="bg-gray-400 rounded-lg h-24 flex items-center justify-center text-gray-600 font-semibold"
              >
                {/* TODO: Diseñar card de ganador con información */}
                <div className="text-center">
                  <p className="font-bold">{winner.username}</p>
                  <p className="text-sm">${winner.amount}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  )
}
