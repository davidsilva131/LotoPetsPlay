'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useAuthStore } from '@/lib/store/auth-store';
import { useRouter } from 'next/navigation';
import { showToast } from '@/lib/utils/toast';
import { supabase } from '@/src/infrastructure/config/supabase';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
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
        console.error('Error al cerrar sesión en Supabase:', error);
      }

      showToast.success('Sesión cerrada', 'Has cerrado sesión correctamente');
      router.push('/');
    } catch (error) {
      console.error('Error en logout:', error);
      showToast.error('Error al cerrar sesión');
      setIsLoggingOut(false);
    }
  }

  const handleRecharge = () => {
    router.push('/recharge');
  };

  // Formatear saldo
  const balance = user?.balance || 0;
  const formattedBalance = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(balance);

  const getInitials = () => {
    const first = user?.firstName?.charAt(0) || '';
    const last = user?.lastName?.charAt(0) || '';
    return `${first}${last}`.toUpperCase() || 'U';
  };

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
            {/* Botón de Recargar */}
            <Button
              onClick={handleRecharge}
              className="bg-linear-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold shadow-lg hover:shadow-xl transition-all"
              size="default"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                />
              </svg>
              Recargar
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
                    <Avatar className="h-10 w-10 border-2 border-white/20 shadow-lg">
                      <AvatarImage src={user?.profileImage} alt={user?.firstName || 'Usuario'} />
                      <AvatarFallback className="bg-linear-to-br from-purple-500 via-pink-500 to-rose-500 text-white font-bold text-sm">
                        {getInitials()}
                      </AvatarFallback>
                    </Avatar>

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
                className="w-64 bg-white/95 backdrop-blur-md border-purple-200 shadow-xl"
              >
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-2">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12 border-2 border-purple-200">
                        <AvatarImage src={user?.profileImage} alt={user?.firstName || 'Usuario'} />
                        <AvatarFallback className="bg-linear-to-br from-purple-500 via-pink-500 to-rose-500 text-white font-bold">
                          {getInitials()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col">
                        <p className="text-sm font-semibold text-gray-900">
                          {user?.username || `${user?.firstName} ${user?.lastName}`}
                        </p>
                        <p className="text-xs text-gray-500">{user?.email}</p>
                      </div>
                    </div>
                    <Separator />
                    <div className="flex justify-between items-center px-2 py-1 bg-green-50 rounded-md border border-green-200">
                      <span className="text-xs font-medium text-gray-600">Saldo disponible</span>
                      <span className="text-sm font-bold text-green-600">{formattedBalance}</span>
                    </div>
                  </div>
                </DropdownMenuLabel>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={() => router.push('/profile')}
                  className="cursor-pointer"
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

                <DropdownMenuItem onClick={handleRecharge} className="cursor-pointer">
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
                      d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  Recargar Saldo
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50"
                >
                  {isLoggingOut ? (
                    <>
                      <div className="w-4 h-4 mr-2 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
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
