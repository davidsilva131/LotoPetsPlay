'use client';

import Image from 'next/image';
import { useUserStats } from '@/lib/hooks/use-user-stats';

export function UserStats() {
  const { onlineUsers, totalUsers, isLoading } = useUserStats();

  if (isLoading) {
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
            {onlineUsers.toLocaleString()}
          </span>
          <span className="text-white text-[10px] leading-tight">En línea</span>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <Image src="/assets/user-red.svg" alt="" width={18} height={18} aria-hidden="true" />
        <div className="flex flex-col">
          <span className="text-[#F32613] text-sm font-bold leading-tight">
            {totalUsers.toLocaleString()}
          </span>
          <span className="text-white text-[10px] leading-tight">Usuarios</span>
        </div>
      </div>
    </aside>
  );
}
