'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { Navbar } from '@/components/home/navbar';
import { Button } from '@/components/ui/button';

export function RechargeSuccessClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get('order_id');
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    if (countdown <= 0) {
      router.push('/home');
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, router]);

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <Image
          src="/backgrounds/Back-1.jpg"
          alt=""
          aria-hidden="true"
          fill
          className="object-cover"
          priority
          quality={100}
        />
        <div className="absolute inset-0 bg-black/40" />
      </div>

      <Navbar />

      <div className="flex items-center justify-center min-h-[calc(100vh-80px)] px-4">
        <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border-2 border-green-400 p-8 max-w-md w-full text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <svg
              className="w-10 h-10 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>

          <h1 className="text-2xl font-bold text-gray-900 mb-2">¡Pago Exitoso!</h1>
          <p className="text-gray-600 mb-2">Tu saldo ha sido acreditado correctamente.</p>
          {orderId && <p className="text-xs text-gray-400 font-mono mb-5">Ref: {orderId}</p>}

          <div className="flex items-center justify-center gap-2 bg-[#00A0AF]/10 border border-[#00A0AF]/30 rounded-lg px-4 py-2.5 mb-6">
            <svg
              className="w-6 h-6"
              viewBox="0 0 60 60"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect width="60" height="60" rx="8" fill="#00A0AF" />
              <text x="5" y="37" fill="white" fontSize="20" fontWeight="bold" fontFamily="Arial">
                Pay
              </text>
              <text x="35" y="37" fill="#FFD100" fontSize="20" fontWeight="bold" fontFamily="Arial">
                U
              </text>
            </svg>
            <span className="text-[#00A0AF] font-semibold text-sm">Procesado por PayU</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={() => router.push('/recharge')}
              variant="outline"
              className="flex-1 border-2 border-[#483E8C] text-[#483E8C] hover:bg-[#483E8C]/5"
            >
              Nueva Recarga
            </Button>
            <Button
              onClick={() => router.push('/home')}
              className="flex-1 bg-linear-to-r from-[#483E8C] via-[#1730C0] to-[#0052FF] text-white hover:opacity-90"
            >
              Ir al Juego ({countdown}s)
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
