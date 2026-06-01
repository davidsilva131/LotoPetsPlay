'use client';

import { useState } from 'react';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { FilterIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  minValue: string;
  maxValue: string;
  onMinChange: (value: string) => void;
  onMaxChange: (value: string) => void;
  onClear: () => void;
}

export function AmountRangeFilter({
  minValue,
  maxValue,
  onMinChange,
  onMaxChange,
  onClear,
}: Props) {
  const [open, setOpen] = useState(false);

  const hasMin = minValue !== '';
  const hasMax = maxValue !== '';
  const hasValue = hasMin || hasMax;

  const getLabel = () => {
    if (!hasValue) return 'Monto';
    if (hasMin && hasMax)
      return `${formatNumber(Number(minValue))} - ${formatNumber(Number(maxValue))}`;
    if (hasMin) return `Desde ${formatNumber(Number(minValue))}`;
    if (hasMax) return `Hasta ${formatNumber(Number(maxValue))}`;
    return 'Monto';
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('es-CO').format(num);
  };

  const handleClear = () => {
    onClear();
    setOpen(false);
  };

  return (
    <div className="space-y-1">
      <label className="text-xs text-white/60">Monto</label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              'w-full flex items-center justify-between px-3 h-9 rounded-md',
              'bg-black/30 border-white/20 text-white text-xs',
              'hover:bg-black/40 hover:text-white transition-colors',
              'focus:outline-none focus:ring-2 focus:ring-purple-500/50',
              hasValue && 'border-purple-500/50 text-purple-400',
            )}
          >
            <span className={hasValue ? 'text-white' : 'text-white/40'}>{getLabel()}</span>
            <FilterIcon className="size-4 text-white/50" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[280px] p-3 bg-gray-900 border-white/20" align="start">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs text-white/60">Desde</label>
                <Input
                  type="number"
                  placeholder="0"
                  value={minValue}
                  onChange={(e) => onMinChange(e.target.value)}
                  className="bg-black/50 border-white/20 text-white text-xs h-9 placeholder:text-white/40 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [&]:[-moz-appearance:textfield]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-white/60">Hasta</label>
                <Input
                  type="number"
                  placeholder="999999"
                  value={maxValue}
                  onChange={(e) => onMaxChange(e.target.value)}
                  className="bg-black/50 border-white/20 text-white text-xs h-9 placeholder:text-white/40 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [&]:[-moz-appearance:textfield]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClear}
                className="text-white/60 hover:text-white hover:bg-white/10 text-xs"
              >
                Limpiar
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
