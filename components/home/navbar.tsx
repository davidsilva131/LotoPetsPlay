'use client';

import { useState, useMemo, useCallback } from 'react';
import Image from 'next/image';
import { useAuthStore } from '@/lib/store/auth-store';
import { useRouter } from 'next/navigation';
import { showToast } from '@/lib/utils/toast';
import { supabase } from '@/src/infrastructure/config/supabase';
import { Button } from '@/components/ui/button';
import { OptimizedAvatar } from '@/components/home/optimized-avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function Navbar() {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    // Prevenir múltiples clicks
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    try {
      // Primero actualizar el store local para respuesta inmediata en UI
      logout();

      // Luego cerrar sesión en Supabase
      const { error } = await supabase.auth.signOut();
      if (error) {
      }

      showToast.success('Sesión cerrada', 'Has cerrado sesión correctamente');
      router.push('/');
    } catch {
      showToast.error('Error al cerrar sesión');
      setIsLoggingOut(false);
    }
  }

  const handleRecharge = () => {
    router.push('/recharge');
  };

  // Formatear saldo
  const balance = user?.balance || 0;
  const formattedBalance = useMemo(
    () =>
      new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(balance),
    [balance],
  );

  const getInitials = useCallback(() => {
    const first = user?.firstName?.charAt(0) || '';
    const last = user?.lastName?.charAt(0) || '';
    return `${first}${last}`.toUpperCase() || 'U';
  }, [user?.firstName, user?.lastName]);

  return (
    <nav className="w-full shadow-lg relative z-50 bg-white/5 backdrop-blur-md border-b border-white/10">
      <div className="container mx-auto px-4 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <div className="shrink-0 cursor-pointer" onClick={() => router.push('/home')}>
            <Image
              src="/assets/LotoPetsPlay.svg"
              alt="Loto Pets Play"
              width={180}
              height={54}
              className="h-12 w-auto"
              priority
            />
          </div>

          {/* User Menu */}
          <div className="flex items-center gap-3">
            {/* Botón de Saldo (visible en todas las vistas) */}
            <Button
              onClick={handleRecharge}
              className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold shadow-lg hover:shadow-xl transition-all flex items-center gap-2 px-3 py-2 rounded-lg text-sm md:px-4 md:py-2 md:rounded-xl md:text-base"
              size="sm"
            >
              <svg
                className="w-4 h-4 md:w-5 md:h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                />
              </svg>
              <span>{formattedBalance}</span>
              <svg
                className="w-3 h-3 md:w-4 md:h-4 opacity-70"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                />
              </svg>
            </Button>

            {/* Dropdown Menu del Usuario */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative h-14 px-3 hover:bg-white/10 rounded-xl transition-all"
                >
                  <div className="flex items-center gap-3">
                    {/* Avatar */}
                    <OptimizedAvatar
                      src={user?.profileImage}
                      alt={user?.firstName || 'Usuario'}
                      fallback={getInitials()}
                      size={40}
                      className="border-2 border-white/20 shadow-lg"
                      fallbackClassName="bg-linear-to-br from-purple-500 via-pink-500 to-rose-500 text-white font-bold text-sm"
                    />

                    {/* Info del usuario */}
                    <div className="hidden md:flex flex-col items-start">
                      <span className="text-white font-semibold text-sm leading-tight">
                        {user?.username || `${user?.firstName} ${user?.lastName}`}
                      </span>
                      <Badge
                        variant="secondary"
                        className="bg-green-500/20 text-green-400 border-green-500/30 text-xs mt-1 font-semibold"
                      >
                        {formattedBalance}
                      </Badge>
                    </div>

                    {/* Icono de chevron */}
                    <svg
                      className="w-4 h-4 text-white/70"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </div>
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className="w-64 bg-gray-900 backdrop-blur-md border-white/20 shadow-2xl shadow-black/50"
              >
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-2">
                    <div
                      className="flex items-center gap-3 cursor-pointer"
                      onClick={() => router.push('/profile')}
                    >
                      <OptimizedAvatar
                        src={user?.profileImage}
                        alt={user?.firstName || 'Usuario'}
                        fallback={getInitials()}
                        size={48}
                        className="border-2 border-white/20"
                        fallbackClassName="bg-linear-to-br from-purple-500 via-pink-500 to-rose-500 text-white font-bold"
                      />
                      <div className="flex flex-col">
                        <p className="text-sm font-semibold text-white">
                          {user?.username || `${user?.firstName} ${user?.lastName}`}
                        </p>
                        <p className="text-xs text-white/60">{user?.email}</p>
                      </div>
                    </div>
                    <Separator className="bg-white/10" />
                    <div
                      className="flex justify-between items-center px-2 py-1 bg-green-500/10 rounded-md border border-green-500/20 cursor-pointer"
                      onClick={() => router.push('/recharge')}
                    >
                      <span className="text-xs font-medium text-white/70">Saldo disponible</span>
                      <span className="text-sm font-bold text-green-400">{formattedBalance}</span>
                    </div>
                  </div>
                </DropdownMenuLabel>

                <DropdownMenuSeparator className="bg-white/10" />

                <DropdownMenuItem
                  onClick={() => router.push('/profile')}
                  className="cursor-pointer text-white focus:bg-white/10 focus:text-white"
                >
                  <svg
                    className="w-4 h-4 mr-2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                    />
                  </svg>
                  Ver Perfil
                </DropdownMenuItem>

                <DropdownMenuSeparator className="bg-white/10" />

                <DropdownMenuItem
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="cursor-pointer text-red-400 focus:bg-red-500/10 focus:text-red-400"
                >
                  {isLoggingOut ? (
                    <>
                      <div className="w-4 h-4 mr-2 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
                      Cerrando sesión...
                    </>
                  ) : (
                    <>
                      <svg
                        className="w-4 h-4 mr-2"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                        />
                      </svg>
                      Cerrar Sesión
                    </>
                  )}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </nav>
  );
}
