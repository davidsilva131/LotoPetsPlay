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
    <div className="bg-[#0a0a1a] rounded-2xl p-6 border border-gray-700">
      {/* Tablero de números */}
      <div className="grid grid-cols-16 gap-0.5 mb-6 w-full">
        {ANIMALS.map((animal) => {
          const isSelected = selectedNumbers.has(animal.number)
          return (
            <button
              key={animal.number}
              onClick={() => handleNumberClick(animal.number)}
              className={`
                w-14 h-14 flex flex-col items-center justify-center
                border transition-all transform hover:scale-110 hover:z-10
                ${isSelected 
                  ? 'border-yellow-400 bg-yellow-500/30 scale-105 z-10' 
                  : 'border-white hover:border-yellow-300 bg-black/40'
                }
              `}
            >
              <span className="text-xl leading-none">{animal.icon}</span>
              <span className="text-white text-[9px] font-bold leading-none mt-1">{animal.number}</span>
            </button>
          )
        })}
      </div>

      {/* Sección de apuesta */}
      <div className="flex flex-col lg:flex-row items-center justify-center gap-4">
        {/* Saldo */}
        <div className="flex flex-col items-center bg-black/60 rounded-lg px-6 py-3 border border-gray-600">
          <span className="text-gray-400 text-sm">USD</span>
          <span className="text-orange-400 text-2xl font-bold">
            ${userBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className="text-orange-400 text-xs font-semibold">SALDO</span>
        </div>

        {/* Apuesta Total */}
        <div className="flex items-center gap-4 bg-blue-900 rounded-lg px-6 py-3 flex-1 max-w-md">
          <button 
            onClick={() => {
              const newAmount = Math.max(0, parseFloat(betAmount || '0') - 1000)
              handleBetAmountChange(newAmount.toString())
            }}
            className="w-10 h-10 bg-blue-700 hover:bg-blue-600 rounded text-white text-2xl font-bold flex items-center justify-center"
          >
            −
          </button>
          
          <div className="flex-1 text-center">
            <span className="text-gray-300 text-sm block">USD</span>
            <input
              type="text"
              value={`$${betAmount}`}
              onChange={(e) => {
                const value = e.target.value.replace(/[^0-9.]/g, '')
                handleBetAmountChange(value)
              }}
              className="bg-transparent text-white text-3xl font-bold text-center w-full outline-none"
              placeholder="$0,00"
            />
            <span className="text-white text-xs font-semibold block">APUESTA TOTAL</span>
          </div>

          <button 
            onClick={() => {
              const newAmount = parseFloat(betAmount || '0') + 1000
              handleBetAmountChange(newAmount.toString())
            }}
            className="w-10 h-10 bg-blue-700 hover:bg-blue-600 rounded text-white text-2xl font-bold flex items-center justify-center"
          >
            +
          </button>
        </div>

        {/* Ganancia */}
        <div className="flex flex-col items-center bg-black/60 rounded-lg px-6 py-3 border border-gray-600">
          <span className="text-gray-400 text-sm">USD</span>
          <span className="text-green-400 text-2xl font-bold">
            ${potentialWin.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className="text-green-400 text-xs font-semibold">GANANCIA</span>
        </div>
      </div>

      {/* Términos y condiciones */}
      <div className="mt-4 flex items-center justify-center gap-2">
        <input
          type="checkbox"
          id="terms"
          checked={acceptTerms}
          onChange={(e) => setAcceptTerms(e.target.checked)}
          className="w-4 h-4 accent-blue-600"
        />
        <label htmlFor="terms" className="text-white text-sm underline cursor-pointer">
          Acepto términos y condiciones
        </label>
      </div>

      {/* Botón de apostar */}
      <div className="mt-4 flex justify-center">
        <button
          onClick={handlePlaceBet}
          disabled={!acceptTerms || totalBet <= 0 || selectedNumbers.size === 0}
          className="bg-yellow-500 hover:bg-yellow-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-black font-bold text-xl px-16 py-3 rounded-lg transition-all transform hover:scale-105 disabled:scale-100 uppercase"
        >
          Apostar
        </button>
      </div>
    </div>
  )
}
