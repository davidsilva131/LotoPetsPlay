'use client';

import { useState, useEffect } from 'react';
import { ANIMALS } from '@/lib/data/animals';
import type { Bet } from '@/src/domain/entities/Bet';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from '@/components/ui/command';
import { SearchIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AnimalSearchComboboxProps {
  disabled?: boolean;
  selectedAnimal: { number: string; name: string } | null;
  existingBets: Bet[];
  onSelect: (animal: { number: string; name: string }) => void;
}

export function AnimalSearchCombobox({
  disabled = false,
  selectedAnimal,
  existingBets,
  onSelect,
}: AnimalSearchComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (selectedAnimal) {
      setSearch('');
    }
  }, [selectedAnimal]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const filteredAnimals = ANIMALS.filter((animal) => {
    const searchLower = search.toLowerCase();
    return animal.name.toLowerCase().includes(searchLower) || animal.number.includes(search);
  });

  const getExistingBet = (animalNumber: string) => {
    return existingBets.find((bet) => bet.animalNumber === animalNumber);
  };

  const handleSelect = (animal: { number: string; name: string }) => {
    onSelect(animal);
    setOpen(false);
    setSearch('');
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={cn(
            'w-full flex items-center justify-between px-4 py-3 rounded-lg',
            'bg-black/60 border border-gray-600 hover:border-yellow-400/50',
            'transition-all text-left',
            disabled && 'opacity-50 cursor-not-allowed',
          )}
        >
          <span className="flex items-center gap-2">
            {selectedAnimal ? (
              <>
                <span className="text-yellow-400 font-semibold">
                  {selectedAnimal.name} ({selectedAnimal.number})
                </span>
                {selectedAnimal.number === '27' && (
                  <span className="text-pink-400 text-xs bg-pink-900/40 px-2 py-0.5 rounded">
                    Dogblette 100x
                  </span>
                )}
              </>
            ) : (
              <span className="text-gray-400">Buscar animal...</span>
            )}
          </span>
          <SearchIcon className="size-5 text-gray-400" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[calc(100vw-2rem)] max-w-[400px] p-0 bg-[#0a0a1a] border-gray-700"
        align="start"
      >
        <Command className="bg-[#0a0a1a] text-white">
          <CommandInput
            placeholder="Buscar nombre o número..."
            value={search}
            onValueChange={setSearch}
            className="border-gray-700 text-white placeholder:text-gray-500"
          />
          <CommandList>
            <CommandEmpty className="text-gray-400 py-6">No se encontraron animales</CommandEmpty>
            <CommandGroup className="max-h-[300px] overflow-y-auto">
              {filteredAnimals.map((animal) => {
                const existingBet = getExistingBet(animal.number);
                const hasBet = !!existingBet;
                const isDogblette = animal.number === '27';

                return (
                  <CommandItem
                    key={animal.number}
                    value={`${animal.name} ${animal.number}`}
                    onSelect={() => handleSelect({ number: animal.number, name: animal.name })}
                    className="flex items-center justify-between py-2 px-3 cursor-pointer hover:bg-gray-700 data-[selected=true]:bg-yellow-500/30"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-white font-medium">{animal.name}</span>
                      <span className="text-gray-400">({animal.number})</span>
                      {isDogblette && (
                        <span className="text-pink-400 text-xs bg-pink-900/40 px-2 py-0.5 rounded">
                          Dogblette 100x
                        </span>
                      )}
                    </div>
                    {hasBet && (
                      <span className="text-green-400 text-xs bg-green-900/40 px-2 py-0.5 rounded">
                        Apostado: ${existingBet.betAmount}
                      </span>
                    )}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
