'use client';

import { useState, useMemo } from 'react';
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
import { SearchIcon, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AnimalSearchComboboxProps {
  disabled?: boolean;
  selectedAnimal: { number: string; name: string } | null;
  selectedAnimals?: Map<string, { number: string; name: string }>;
  isMultipleMode?: boolean;
  dogNumber?: number;
  existingBets: Bet[];
  onSelect: (animal: { number: string; name: string }) => void;
  onToggleMultiple?: (animal: { number: string; name: string }) => void;
  onRemoveMultiple?: (animalNumber: string) => void;
}

export function AnimalSearchCombobox({
  disabled = false,
  selectedAnimal,
  selectedAnimals,
  isMultipleMode = false,
  dogNumber = 27,
  existingBets,
  onSelect,
  onToggleMultiple,
  onRemoveMultiple,
}: AnimalSearchComboboxProps) {
  const dogNumberString = String(dogNumber).padStart(2, '0');
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filteredAnimals = useMemo(() => {
    const searchLower = search.toLowerCase();
    return ANIMALS.filter(
      (animal) => animal.name.toLowerCase().includes(searchLower) || animal.number.includes(search),
    );
  }, [search]);

  const getExistingBet = (animalNumber: string) => {
    return existingBets.find((bet) => bet.animalNumber === animalNumber);
  };

  const handleSelect = (animal: { number: string; name: string }) => {
    if (isMultipleMode && onToggleMultiple) {
      onToggleMultiple(animal);
    } else {
      onSelect(animal);
      setOpen(false);
      setSearch('');
    }
  };

  const isAnimalSelected = (animalNumber: string) => {
    return selectedAnimals?.has(animalNumber) ?? false;
  };

  const selectedAnimalsArray = useMemo(
    () => (selectedAnimals ? Array.from(selectedAnimals.values()) : []),
    [selectedAnimals],
  );

  return (
    <div className="w-full">
      {isMultipleMode && selectedAnimalsArray.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-3 p-3 bg-black/40 rounded-lg border border-gray-700">
          <span className="text-gray-400 text-xs">Seleccionados:</span>
          {selectedAnimalsArray.map((animal) => (
            <span
              key={animal.number}
              className="flex items-center gap-1 px-2 py-1 bg-yellow-500/20 border border-yellow-500/40 rounded-full text-xs text-yellow-400"
            >
              {animal.name} ({animal.number})
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveMultiple?.(animal.number);
                }}
                className="hover:text-red-400 transition-colors"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}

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
              {isMultipleMode && selectedAnimalsArray.length > 0 ? (
                <span className="text-yellow-400 font-semibold">
                  {selectedAnimalsArray.length} animal(es) seleccionado(s)
                </span>
              ) : selectedAnimal ? (
                <>
                  <span className="text-yellow-400 font-semibold">
                    {selectedAnimal.name} ({selectedAnimal.number})
                  </span>
                  {selectedAnimal.number === dogNumberString && (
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
                  const isDogblette = animal.number === dogNumberString;
                  const isSelected = isAnimalSelected(animal.number);

                  return (
                    <CommandItem
                      key={animal.number}
                      value={`${animal.name} ${animal.number}`}
                      onSelect={() => handleSelect({ number: animal.number, name: animal.name })}
                      className={cn(
                        'flex items-center justify-between py-2 px-3 cursor-pointer hover:bg-gray-700 data-[selected=true]:bg-yellow-500/30',
                        isSelected && 'bg-yellow-500/20 border border-yellow-500/40',
                      )}
                    >
                      <div className="flex items-center gap-2">
                        {isMultipleMode && (
                          <div
                            className={cn(
                              'w-4 h-4 border rounded flex items-center justify-center',
                              isSelected ? 'bg-yellow-400 border-yellow-400' : 'border-gray-500',
                            )}
                          >
                            {isSelected && (
                              <svg
                                className="size-3 text-black"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={3}
                                  d="M5 13l4 4L19 7"
                                />
                              </svg>
                            )}
                          </div>
                        )}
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
    </div>
  );
}
