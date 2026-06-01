const lastWinners = [
  { id: 1, name: 'Ganador 1', amount: '$1000' },
  { id: 2, name: 'Ganador 2', amount: '$500' },
  { id: 3, name: 'Ganador 3', amount: '$750' },
  { id: 4, name: 'Ganador 4', amount: '$2000' },
];

export function WinnersSection() {
  return (
    <aside className="hidden sm:block lg:w-1/2 max-w-md w-full" aria-labelledby="winners-title">
      <div className="bg-transparent border-2 border-[#F2D231] rounded-lg p-6">
        <h2 id="winners-title" className="text-[#F2D231] text-2xl font-bold mb-6 text-center">
          Últimos Ganadores
        </h2>

        <ul className="space-y-4">
          {lastWinners.map((winner) => (
            <li
              key={winner.id}
              className="bg-gray-400 rounded-lg h-24 flex items-center justify-center text-gray-600 font-semibold"
            >
              {/* Placeholder para información del ganador */}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
