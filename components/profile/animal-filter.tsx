'use client';

import { useState } from 'react';
import { ANIMALS } from '@/lib/data/animals';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from '@/components/ui/command';
import { ChevronDownIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export function AnimalFilter({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filteredAnimals = ANIMALS.filter((animal) => {
    const searchLower = search.toLowerCase();
    return animal.name.toLowerCase().includes(searchLower) || animal.number.includes(search);
  });

  const selectedAnimal = ANIMALS.find(
    (a) => `${a.number} ${a.name}`.toLowerCase() === value.toLowerCase() || a.name === value,
  );

  return (
    <div className="space-y-1">
      <label className="text-xs text-white/60">Animal</label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              'w-full flex items-center justify-between px-3 h-9 rounded-md',
              'bg-black/30 border-white/20 text-white text-xs',
              'hover:bg-black/40 hover:text-white transition-colors',
              'focus:outline-none focus:ring-2 focus:ring-purple-500/50',
            )}
          >
            <span className={selectedAnimal ? 'text-white' : 'text-white/40'}>
              {selectedAnimal ? `${selectedAnimal.name} (${selectedAnimal.number})` : 'Todos'}
            </span>
            <ChevronDownIcon className="size-4 text-white/50" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[280px] p-0 bg-[#0a0a1a] border-gray-700" align="start">
          <Command className="bg-[#0a0a1a] text-white">
            <CommandInput
              placeholder="Buscar nombre o número..."
              value={search}
              onValueChange={setSearch}
              className="border-gray-700 text-white placeholder:text-gray-500"
            />
            <CommandList>
              <CommandEmpty className="text-gray-400 py-6 text-center">
                No se encontraron animales
              </CommandEmpty>
              <CommandGroup className="max-h-[300px] overflow-y-auto">
                <CommandItem
                  value="todos"
                  onSelect={() => {
                    onChange('');
                    setOpen(false);
                    setSearch('');
                  }}
                  className={cn(
                    'py-2 px-3 cursor-pointer hover:bg-gray-700 data-[selected=true]:bg-gray-700 text-sm',
                    value === '' && 'bg-gray-700 text-purple-400',
                  )}
                >
                  <span className="text-white/40">Todos</span>
                </CommandItem>
                {filteredAnimals.map((animal) => {
                  const isSelected = value === `${animal.number} ${animal.name}`;
                  return (
                    <CommandItem
                      key={animal.number}
                      value={`${animal.name} ${animal.number}`}
                      onSelect={() => {
                        onChange(`${animal.number} ${animal.name}`);
                        setOpen(false);
                        setSearch('');
                      }}
                      className={cn(
                        'py-2 px-3 cursor-pointer hover:bg-gray-700 data-[selected=true]:bg-gray-700 text-sm',
                        isSelected && 'bg-gray-700 text-purple-400',
                      )}
                    >
                      <span className="text-white font-medium">{animal.name}</span>
                      <span className="text-gray-400 ml-2">({animal.number})</span>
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
