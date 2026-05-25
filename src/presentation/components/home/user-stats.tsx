'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { getUserStatsUseCase } from '@/infrastructure/di/container';
import type { UserStats } from '@/domain/entities';

export function UserStatsComponent() {
  const [stats, setStats] = useState<UserStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const data = await getUserStatsUseCase.execute();
        setStats(data);
      } catch (error) {
        console.error('Error loading user stats:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadStats();
  }, []);

  if (isLoading || !stats) {
    return (
      <aside
        className="flex gap-6 items-center justify-start px-8 py-3 min-w-60"
        aria-label="Estadísticas de usuarios"
      >
        <div className="text-white text-xs">Cargando...</div>
      </aside>
    );
  }

  return (
    <aside
      className="flex gap-6 items-center justify-start px-8 py-3 min-w-60"
      aria-label="Estadísticas de usuarios"
    >
      <div className="flex items-center gap-1.5">
        <Image src="/assets/online-red.svg" alt="" width={18} height={18} aria-hidden="true" />
        <div className="flex flex-col">
          <span className="text-[#F32613] text-sm font-bold leading-tight">
            {stats.onlineUsers.toLocaleString()}
          </span>
          <span className="text-white text-[10px] leading-tight">En línea</span>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <Image src="/assets/user-red.svg" alt="" width={18} height={18} aria-hidden="true" />
        <div className="flex flex-col">
          <span className="text-[#F32613] text-sm font-bold leading-tight">
            {stats.totalUsers.toLocaleString()}
          </span>
          <span className="text-white text-[10px] leading-tight">Usuarios</span>
        </div>
      </div>
    </aside>
  );
}
