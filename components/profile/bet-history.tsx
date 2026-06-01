'use client';

import { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { DateRange } from 'react-day-picker';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { AnimalFilter } from './animal-filter';
import { AmountRangeFilter } from './amount-range-filter';
import { supabase } from '@/src/infrastructure/config/supabase';

interface BetHistoryItem {
  id: string;
  roundId: string;
  roundNumber: number;
  animalNumber: string;
  animalName: string;
  betAmount: number;
  potentialWin: number;
  isWinner: boolean;
  payoutAmount: number;
  winningAnimal: string | null;
  roundStatus: string;
  createdAt: string;
}

interface BetHistoryResponse {
  data: BetHistoryItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface Props {
  className?: string;
}

export function BetHistory({ className }: Props) {
  const [bets, setBets] = useState<BetHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [limit] = useState(10);

  const [filters, setFilters] = useState({
    animal: '',
    isWinner: 'all',
    minAmount: '',
    maxAmount: '',
  });

  const [dateRange, setDateRange] = useState<DateRange>({ from: undefined, to: undefined });

  const fetchBets = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      if (!token) {
        setIsLoading(false);
        return;
      }

      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });

      if (filters.animal) params.set('animal', filters.animal);
      if (filters.isWinner !== 'all') params.set('isWinner', filters.isWinner);
      if (dateRange.from) params.set('dateFrom', format(dateRange.from, 'yyyy-MM-dd'));
      if (dateRange.to) params.set('dateTo', format(dateRange.to, 'yyyy-MM-dd'));
      if (filters.minAmount) params.set('minAmount', filters.minAmount);
      if (filters.maxAmount) params.set('maxAmount', filters.maxAmount);

      const res = await fetch(`/api/bets/history?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const json = await res.json();

      if (!json.success) {
        throw new Error(json.error || 'Error al cargar el historial');
      }

      const data: BetHistoryResponse = json.data;
      setBets(data.data || []);
      setTotalPages(data.totalPages || 0);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, filters, dateRange]);

  useEffect(() => {
    fetchBets();
  }, [fetchBets]);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleDateRangeChange = (range: DateRange | undefined) => {
    setDateRange(range ?? { from: undefined, to: undefined });
    setPage(1);
  };

  const handleClearFilters = () => {
    setFilters({
      animal: '',
      isWinner: 'all',
      minAmount: '',
      maxAmount: '',
    });
    setDateRange({ from: undefined, to: undefined });
    setPage(1);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('es-CO').format(num);
  };

  const getGainLoss = (bet: BetHistoryItem) => {
    if (bet.isWinner) {
      return { value: bet.payoutAmount, isWinner: true };
    }
    return { value: bet.betAmount, isWinner: false };
  };

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);

      if (page > 3) {
        pages.push('...');
      }

      const start = Math.max(2, page - 1);
      const end = Math.min(totalPages - 1, page + 1);

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (page < totalPages - 2) {
        pages.push('...');
      }

      pages.push(totalPages);
    }

    return pages;
  };

  const getDateRangeLabel = () => {
    if (dateRange.from && dateRange.to) {
      return `${format(dateRange.from, 'dd/MM/yyyy', { locale: es })} - ${format(dateRange.to, 'dd/MM/yyyy', { locale: es })}`;
    }
    if (dateRange.from) {
      return `${format(dateRange.from, 'dd/MM/yyyy', { locale: es })} - ...`;
    }
    return 'Seleccionar rango';
  };

  return (
    <Card className={`bg-white/5 border-white/10 ${className || ''}`}>
      <CardHeader className="pb-4 pt-4 px-4 md:px-6 border-b border-white/10">
        <CardTitle className="text-lg font-bold text-white">Historial de Apuestas</CardTitle>
      </CardHeader>

      <CardContent className="px-4 md:px-6 pb-4 pt-4 space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
          <Popover>
            <div className="space-y-1">
              <Label className="text-xs text-white/60">Rango de fechas</Label>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start text-left font-normal bg-black/30 border-white/20 text-white text-xs h-9 px-3 hover:bg-black/40 hover:text-white"
                >
                  {getDateRangeLabel()}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 bg-gray-900 border-white/20" align="start">
                <Calendar
                  mode="range"
                  selected={dateRange}
                  onSelect={handleDateRangeChange}
                  numberOfMonths={1}
                  required={false}
                  disabled={{ after: new Date() }}
                  className="text-white"
                />
                {(dateRange.from || dateRange.to) && (
                  <div className="flex justify-end p-2 border-t border-white/10">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDateRange({ from: undefined, to: undefined })}
                      className="text-white/60 hover:text-white hover:bg-white/10 text-xs"
                    >
                      Limpiar fechas
                    </Button>
                  </div>
                )}
              </PopoverContent>
            </div>
          </Popover>

          <AnimalFilter
            value={filters.animal}
            onChange={(value) => handleFilterChange('animal', value)}
          />

          <AmountRangeFilter
            minValue={filters.minAmount}
            maxValue={filters.maxAmount}
            onMinChange={(value) => handleFilterChange('minAmount', value)}
            onMaxChange={(value) => handleFilterChange('maxAmount', value)}
            onClear={() => {
              handleFilterChange('minAmount', '');
              handleFilterChange('maxAmount', '');
            }}
          />

          <div className="space-y-1">
            <Label className="text-xs text-white/60">Resultado</Label>
            <Select
              value={filters.isWinner}
              onValueChange={(value) => handleFilterChange('isWinner', value)}
            >
              <SelectTrigger className="bg-black/30 border-white/20 text-white text-xs h-9 [&>span]:text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-white/20 text-white">
                <SelectItem value="all" className="text-white focus:bg-white/10 focus:text-white">
                  Todos
                </SelectItem>
                <SelectItem value="true" className="text-white focus:bg-white/10 focus:text-white">
                  Ganó
                </SelectItem>
                <SelectItem value="false" className="text-white focus:bg-white/10 focus:text-white">
                  Perdió
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {(filters.animal !== '' ||
          filters.isWinner !== 'all' ||
          filters.minAmount !== '' ||
          filters.maxAmount !== '' ||
          dateRange.from !== undefined ||
          dateRange.to !== undefined) && (
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearFilters}
              className="text-white/60 hover:text-white hover:bg-white/10 text-xs"
            >
              Limpiar filtros
            </Button>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: limit }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full bg-white/10" />
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-8 text-red-400 text-sm">{error}</div>
        ) : bets.length === 0 ? (
          <div className="text-center py-8 text-white/50 text-sm border border-white/10 rounded-lg bg-white/5">
            No tienes apuestas registradas
          </div>
        ) : (
          <>
            <div className="rounded-lg overflow-hidden border border-white/20 bg-black/20">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/20 bg-purple-900/30">
                    <TableHead className="text-white/90 text-xs md:text-sm font-semibold py-3 md:py-4 px-3 md:px-6">
                      Animal
                    </TableHead>
                    <TableHead className="text-white/90 text-xs md:text-sm font-semibold py-3 md:py-4 px-3 md:px-6 text-center">
                      Monto Apostado
                    </TableHead>
                    <TableHead className="text-white/90 text-xs md:text-sm font-semibold py-3 md:py-4 px-3 md:px-6 text-center">
                      Ganancia/Perdida
                    </TableHead>
                    <TableHead className="text-white/90 text-xs md:text-sm font-semibold py-3 md:py-4 px-3 md:px-6">
                      Fecha
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bets.map((bet) => {
                    const gainLoss = getGainLoss(bet);
                    return (
                      <TableRow key={bet.id} className="border-white/10 hover:bg-white/5">
                        <TableCell className="text-white text-sm md:text-base font-medium py-3 md:py-4 px-3 md:px-6">
                          {bet.animalName}
                        </TableCell>
                        <TableCell className="text-white text-sm md:text-base text-center py-3 md:py-4 px-3 md:px-6">
                          {formatNumber(bet.betAmount)}
                        </TableCell>
                        <TableCell
                          className={`text-sm md:text-base text-center font-semibold py-3 md:py-4 px-3 md:px-6 ${
                            gainLoss.isWinner ? 'text-green-400' : 'text-red-400'
                          }`}
                        >
                          {gainLoss.isWinner ? '+' : '-'}
                          {formatNumber(gainLoss.value)}
                        </TableCell>
                        <TableCell className="text-white text-sm md:text-base py-3 md:py-4 px-3 md:px-6">
                          {format(new Date(bet.createdAt), 'dd/MM/yyyy HH:mm', { locale: es })}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-sm text-white/50">Total: {formatNumber(total)} apuestas</span>

              {totalPages > 1 && (
                <Pagination>
                  <PaginationContent className="gap-1">
                    <PaginationItem>
                      <PaginationPrevious
                        onClick={() => page > 1 && handlePageChange(page - 1)}
                        className={
                          page === 1
                            ? 'pointer-events-none opacity-50 text-white/40'
                            : 'text-white/70 hover:bg-white/10 hover:text-white'
                        }
                      />
                    </PaginationItem>

                    {getPageNumbers().map((p, i) =>
                      typeof p === 'number' ? (
                        <PaginationItem key={i}>
                          <PaginationLink
                            onClick={() => handlePageChange(p)}
                            isActive={page === p}
                            className={
                              page === p
                                ? 'bg-purple-600 text-white border-purple-600'
                                : 'text-white/70 hover:bg-white/10 hover:text-white border border-white/20'
                            }
                          >
                            {p}
                          </PaginationLink>
                        </PaginationItem>
                      ) : (
                        <PaginationItem key={i}>
                          <span className="text-white/50 px-2">...</span>
                        </PaginationItem>
                      ),
                    )}

                    <PaginationItem>
                      <PaginationNext
                        onClick={() => page < totalPages && handlePageChange(page + 1)}
                        className={
                          page === totalPages
                            ? 'pointer-events-none opacity-50 text-white/40'
                            : 'text-white/70 hover:bg-white/10 hover:text-white'
                        }
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
