'use client'

import { useState } from 'react'
import { ANIMALS } from '@/lib/data/animals'

interface BettingBoardProps {
  userBalance: number
  onPlaceBet?: (amount: number, selectedNumbers: string[]) => void
}

export function BettingBoard({ userBalance, onPlaceBet }: BettingBoardProps) {
  const [betAmount, setBetAmount] = useState('')
  const [totalBet, setTotalBet] = useState(0)
  const [potentialWin, setPotentialWin] = useState(0)
  const [selectedNumbers, setSelectedNumbers] = useState<Set<string>>(new Set())
  const [acceptTerms, setAcceptTerms] = useState(false)

  const handleNumberClick = (number: string) => {
    const newSelected = new Set(selectedNumbers)
    if (newSelected.has(number)) {
      newSelected.delete(number)
    } else {
      newSelected.add(number)
    }
    setSelectedNumbers(newSelected)
  }

  const handleBetAmountChange = (value: string) => {
    setBetAmount(value)
    const amount = parseFloat(value) || 0
    setTotalBet(amount)
    // Calcular ganancia potencial (ejemplo: 40x el monto apostado)
    setPotentialWin(amount * 40)
  }

  const handlePlaceBet = () => {
    if (acceptTerms && totalBet > 0 && selectedNumbers.size > 0) {
      onPlaceBet?.(totalBet, Array.from(selectedNumbers))
    }
  }

  return (
    <div className="bg-[#0a0a1a] rounded-xl md:rounded-2xl p-3 md:p-6 border border-gray-700">
      {/* Tablero de números */}
      <div className="w-full overflow-x-auto mb-4 md:mb-6 -mx-3 md:mx-0 px-3 md:px-0">
        <div className="inline-grid grid-cols-16 gap-0.5 min-w-max md:min-w-0 w-full">
          {ANIMALS.map((animal) => {
            const isSelected = selectedNumbers.has(animal.number)
            return (
              <button
                key={animal.number}
                onClick={() => handleNumberClick(animal.number)}
                className={`
                  w-9 h-9 sm:w-10 sm:h-10 md:w-12 md:h-12 lg:w-14 lg:h-14 flex flex-col items-center justify-center
                  border transition-all transform hover:scale-110 hover:z-10
                  ${isSelected 
                    ? 'border-yellow-400 bg-yellow-500/30 scale-105 z-10' 
                    : 'border-white hover:border-yellow-300 bg-black/40'
                  }
                `}
              >
                <span className="text-sm sm:text-base md:text-lg lg:text-xl leading-none">{animal.icon}</span>
                <span className="text-white text-[6px] sm:text-[7px] md:text-[8px] lg:text-[9px] font-bold leading-none mt-0.5">{animal.number}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Sección de apuesta */}
      <div className="flex flex-col lg:flex-row items-center justify-center gap-2 md:gap-4">
        {/* Saldo */}
        <div className="flex flex-col items-center bg-black/60 rounded-lg px-3 md:px-6 py-2 md:py-3 border border-gray-600">
          <span className="text-gray-400 text-xs md:text-sm">USD</span>
          <span className="text-orange-400 text-lg md:text-2xl font-bold">
            ${userBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className="text-orange-400 text-[10px] md:text-xs font-semibold">SALDO</span>
        </div>

        {/* Apuesta Total */}
        <div className="flex items-center gap-2 md:gap-4 bg-blue-900 rounded-lg px-3 md:px-6 py-2 md:py-3 flex-1 max-w-md w-full">
          <button 
            onClick={() => {
              const newAmount = Math.max(0, parseFloat(betAmount || '0') - 1000)
              handleBetAmountChange(newAmount.toString())
            }}
            className="w-8 h-8 md:w-10 md:h-10 bg-blue-700 hover:bg-blue-600 rounded text-white text-xl md:text-2xl font-bold flex items-center justify-center"
          >
            −
          </button>
          
          <div className="flex-1 text-center">
            <span className="text-gray-300 text-xs md:text-sm block">USD</span>
            <input
              type="text"
              value={`$${betAmount}`}
              onChange={(e) => {
                const value = e.target.value.replace(/[^0-9.]/g, '')
                handleBetAmountChange(value)
              }}
              className="bg-transparent text-white text-xl md:text-3xl font-bold text-center w-full outline-none"
              placeholder="$0,00"
            />
            <span className="text-white text-[10px] md:text-xs font-semibold block">APUESTA TOTAL</span>
          </div>

          <button 
            onClick={() => {
              const newAmount = parseFloat(betAmount || '0') + 1000
              handleBetAmountChange(newAmount.toString())
            }}
            className="w-8 h-8 md:w-10 md:h-10 bg-blue-700 hover:bg-blue-600 rounded text-white text-xl md:text-2xl font-bold flex items-center justify-center"
          >
            +
          </button>
        </div>

        {/* Ganancia */}
        <div className="flex flex-col items-center bg-black/60 rounded-lg px-3 md:px-6 py-2 md:py-3 border border-gray-600">
          <span className="text-gray-400 text-xs md:text-sm">USD</span>
          <span className="text-green-400 text-lg md:text-2xl font-bold">
            ${potentialWin.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className="text-green-400 text-[10px] md:text-xs font-semibold">GANANCIA</span>
        </div>
      </div>

      {/* Términos y condiciones */}
      <div className="mt-3 md:mt-4 flex items-center justify-center gap-2">
        <input
          type="checkbox"
          id="terms"
          checked={acceptTerms}
          onChange={(e) => setAcceptTerms(e.target.checked)}
          className="w-3 h-3 md:w-4 md:h-4 accent-blue-600"
        />
        <label htmlFor="terms" className="text-white text-xs md:text-sm underline cursor-pointer">
          Acepto términos y condiciones
        </label>
      </div>

      {/* Botón de apostar */}
      <div className="mt-3 md:mt-4 flex justify-center">
        <button
          onClick={handlePlaceBet}
          disabled={!acceptTerms || totalBet <= 0 || selectedNumbers.size === 0}
          className="bg-yellow-500 hover:bg-yellow-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-black font-bold text-base md:text-xl px-8 md:px-16 py-2 md:py-3 rounded-lg transition-all transform hover:scale-105 disabled:scale-100 uppercase"
        >
          Apostar
        </button>
      </div>
    </div>
  )
}
