'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { ProtectedRoute } from '@/components/providers/protected-route';
import { useAuthStore } from '@/lib/store/auth-store';
import { Navbar } from '@/components/home/navbar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function RechargePage() {
  return (
    <ProtectedRoute>
      <RechargeContent />
    </ProtectedRoute>
  );
}

type PaymentMethod = 'binance' | 'payu' | 'pagomovil';

type BinanceNetwork = 'TRC20' | 'BEP20' | 'ERC20';

interface BinanceForm {
  network: BinanceNetwork;
  amount: string;
  txHash: string;
  proof: File | null;
}

interface PayUForm {
  amount: string;
}

interface PagoMovilForm {
  bank: string;
  cedula: string;
  phone: string;
  amount: string;
  reference: string;
}

const BINANCE_NETWORKS: { value: BinanceNetwork; label: string; address: string }[] = [
  { value: 'TRC20', label: 'TRON (TRC20)', address: 'TXxxxxxxxxxxxxxxxxxxxxxxxxxxxxx' },
  { value: 'BEP20', label: 'BNB Smart Chain (BEP20)', address: '0xxxxxxxxxxxxxxxxxxxxxxxxxxxxx' },
  { value: 'ERC20', label: 'Ethereum (ERC20)', address: '0xxxxxxxxxxxxxxxxxxxxxxxxxxxxx' },
];

const VENEZUELAN_BANKS = [
  'Banesco',
  'Banco de Venezuela',
  'Mercantil',
  'Provincial (BBVA)',
  'BNC',
  'BOD',
  'Venezolano de Crédito',
  'Bicentenario del Pueblo',
  'Banplus',
  'Bancamiga',
  'BanFanb',
  'Banco Exterior',
];

const PRESET_AMOUNTS = ['5', '10', '25', '50', '100', '200'];

function RechargeContent() {
  const { user } = useAuthStore();
  const router = useRouter();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('binance');
  const searchParams = useSearchParams();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [payuError, setPayuError] = useState<string | null>(
    searchParams.get('canceled') === 'true'
      ? 'El pago fue cancelado. Puedes intentarlo de nuevo.'
      : null,
  );

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (searchParams.get('canceled') === 'true') {
      setSelectedMethod('payu');
    }
  }, [searchParams]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const [binanceForm, setBinanceForm] = useState<BinanceForm>({
    network: 'TRC20',
    amount: '',
    txHash: '',
    proof: null,
  });

  const [payuForm, setPayuForm] = useState<PayUForm>({
    amount: '',
  });

  const [pagoMovilForm, setPagoMovilForm] = useState<PagoMovilForm>({
    bank: 'Banesco',
    cedula: '',
    phone: '',
    amount: '',
    reference: '',
  });

  const handleBinanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    // TODO: call API
    await new Promise((r) => setTimeout(r, 1500));
    setIsSubmitting(false);
    setSuccessMessage(
      'Pago enviado correctamente. Tu saldo será acreditado tras la verificación (5-15 minutos).',
    );
  };

  const handleCardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayuError(null);

    if (!payuForm.amount || Number(payuForm.amount) < 1) {
      setPayuError('Por favor selecciona un monto válido.');
      return;
    }

    if (!user?.id) {
      setPayuError('Debes iniciar sesión para recargar.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/payu/create-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: payuForm.amount,
          userId: user.id,
          userEmail: user.email ?? null,
          userName: user.firstName ? `${user.firstName} ${user.lastName ?? ''}`.trim() : null,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.actionUrl || !data.formData) {
        setPayuError(data.error ?? 'No se pudo iniciar el pago. Intenta de nuevo.');
        setIsSubmitting(false);
        return;
      }

      // Submit hidden form to PayU Web Checkout
      const form = document.createElement('form');
      form.method = 'POST';
      form.action = data.actionUrl;
      Object.entries(data.formData as Record<string, string>).forEach(([key, value]) => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = key;
        input.value = value;
        form.appendChild(input);
      });
      document.body.appendChild(form);
      form.submit();
    } catch {
      setPayuError('Error de conexión. Verifica tu internet e intenta de nuevo.');
      setIsSubmitting(false);
    }
  };

  const handlePagoMovilSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    await new Promise((r) => setTimeout(r, 1500));
    setIsSubmitting(false);
    setSuccessMessage(
      'Pago Móvil registrado. Tu saldo será acreditado tras la verificación (5-30 minutos).',
    );
  };

  const balance = user?.balance || 0;
  const formattedBalance = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
  }).format(balance);

  const selectedNetwork = BINANCE_NETWORKS.find((n) => n.value === binanceForm.network);

  if (successMessage) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <Image
            src="/backgrounds/Back-1.jpg"
            alt="Background"
            fill
            className="object-cover"
            priority
            quality={100}
          />
        </div>
        <Navbar />
        <div className="flex items-center justify-center min-h-[calc(100vh-80px)] px-4">
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border-2 border-green-300 p-8 max-w-md w-full text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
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
            <h2 className="text-2xl font-bold text-gray-900 mb-3">¡Solicitud Enviada!</h2>
            <p className="text-gray-600 mb-6">{successMessage}</p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={() => setSuccessMessage('')}
                variant="outline"
                className="flex-1 border-2 border-[#483E8C] text-[#483E8C] hover:bg-[#483E8C]/5"
              >
                Nueva Recarga
              </Button>
              <Button
                onClick={() => router.push('/home')}
                className="flex-1 bg-linear-to-r from-[#483E8C] via-[#1730C0] to-[#0052FF] text-white hover:opacity-90"
              >
                Volver al Juego
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Fondo */}
      <div className="absolute inset-0 -z-10">
        <Image
          src="/backgrounds/Back-1.jpg"
          alt="Background"
          fill
          className="object-cover"
          priority
          quality={100}
        />
        <div className="absolute inset-0 bg-black/40" />
      </div>

      {/* Navbar */}
      <Navbar />

      <main className="container mx-auto px-4 py-6 max-w-4xl">
        {/* Header */}
        <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <Button
              onClick={() => router.push('/home')}
              variant="outline"
              size="sm"
              className="mb-3 bg-white/90 hover:bg-white border-2 border-purple-600 text-purple-700 font-semibold"
            >
              <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
              Volver al Juego
            </Button>
            <h1 className="text-2xl sm:text-3xl font-bold text-white drop-shadow-lg">
              Recargar Saldo
            </h1>
            <p className="text-white/70 text-sm mt-1">Elige tu método de pago preferido</p>
          </div>
          {/* Balance actual */}
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl px-5 py-3 text-right">
            <p className="text-white/60 text-xs font-medium uppercase tracking-wider">
              Saldo actual
            </p>
            <p className="text-white text-xl font-bold">{formattedBalance}</p>
          </div>
        </div>

        {/* Selector de método de pago */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {/* Binance */}
          <button
            onClick={() => setSelectedMethod('binance')}
            className={`relative rounded-xl p-3 sm:p-4 border-2 text-center transition-all duration-200 cursor-pointer ${
              selectedMethod === 'binance'
                ? 'border-[#F0B90B] bg-[#F0B90B]/15 shadow-lg shadow-[#F0B90B]/20 scale-[1.02]'
                : 'border-white/20 bg-white/5 hover:bg-white/10 hover:border-white/40'
            }`}
          >
            {selectedMethod === 'binance' && (
              <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#F0B90B] flex items-center justify-center">
                <svg
                  className="w-3 h-3 text-black"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={3}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </span>
            )}
            {/* Binance logo SVG */}
            <div className="flex justify-center mb-2">
              <svg
                className="w-8 h-8 sm:w-10 sm:h-10"
                viewBox="0 0 126.61 126.61"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M38.73 53.2 63.3 28.64l24.59 24.59 14.3-14.31L63.3 0 24.43 38.9l14.3 14.3zM0 63.31l14.3-14.31 14.31 14.31-14.31 14.3L0 63.31zm38.73 10.1L63.3 98l24.59-24.58 14.31 14.29-14.31 14.3L63.3 126.61l-38.88-38.9-14.3-14.3 14.3-14.3h.01zM98 63.31l14.3-14.31 14.31 14.31-14.31 14.3L98 63.31zm-19.85-.01h.01L63.3 48.44 52.29 59.46l-1.24 1.23-2.54 2.54 1.24 1.24.01.01L63.3 78.17l14.86-14.86.01-.01-.02-.02v.02z"
                  fill="#F0B90B"
                />
              </svg>
            </div>
            <p
              className={`text-xs sm:text-sm font-bold ${selectedMethod === 'binance' ? 'text-[#F0B90B]' : 'text-white/80'}`}
            >
              Binance
            </p>
            <p className="text-white/50 text-[10px] sm:text-xs hidden sm:block">USDT Crypto</p>
          </button>

          {/* PayU */}
          <button
            onClick={() => setSelectedMethod('payu')}
            className={`relative rounded-xl p-3 sm:p-4 border-2 text-center transition-all duration-200 cursor-pointer ${
              selectedMethod === 'payu'
                ? 'border-[#00A0AF] bg-[#00A0AF]/15 shadow-lg shadow-[#00A0AF]/20 scale-[1.02]'
                : 'border-white/20 bg-white/5 hover:bg-white/10 hover:border-white/40'
            }`}
          >
            {selectedMethod === 'payu' && (
              <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#00A0AF] flex items-center justify-center">
                <svg
                  className="w-3 h-3 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={3}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </span>
            )}
            <div className="flex justify-center mb-2">
              <svg
                className="w-8 h-8 sm:w-10 sm:h-10"
                viewBox="0 0 60 60"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect width="60" height="60" rx="8" fill="#00A0AF" />
                <text x="8" y="38" fill="white" fontSize="20" fontWeight="bold" fontFamily="Arial">
                  Pay
                </text>
                <text
                  x="37"
                  y="38"
                  fill="#FFD100"
                  fontSize="20"
                  fontWeight="bold"
                  fontFamily="Arial"
                >
                  U
                </text>
              </svg>
            </div>
            <p
              className={`text-xs sm:text-sm font-bold ${selectedMethod === 'payu' ? 'text-[#00A0AF]' : 'text-white/80'}`}
            >
              Tarjeta
            </p>
            <p className="text-white/50 text-[10px] sm:text-xs hidden sm:block">Crédito/Débito</p>
          </button>

          {/* Pago Móvil */}
          <button
            onClick={() => setSelectedMethod('pagomovil')}
            className={`relative rounded-xl p-3 sm:p-4 border-2 text-center transition-all duration-200 cursor-pointer ${
              selectedMethod === 'pagomovil'
                ? 'border-[#CF142B] bg-[#CF142B]/15 shadow-lg shadow-[#CF142B]/20 scale-[1.02]'
                : 'border-white/20 bg-white/5 hover:bg-white/10 hover:border-white/40'
            }`}
          >
            {selectedMethod === 'pagomovil' && (
              <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#CF142B] flex items-center justify-center">
                <svg
                  className="w-3 h-3 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={3}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </span>
            )}
            <div className="flex justify-center mb-2">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg overflow-hidden flex items-center justify-center">
                {/* Venezuela flag colors + phone icon */}
                <div className="w-full h-full flex flex-col">
                  <div className="flex-1 bg-[#CF142B]" />
                  <div className="flex-1 bg-[#FFD100]" />
                  <div className="flex-1 bg-[#003893]" />
                </div>
              </div>
            </div>
            <p
              className={`text-xs sm:text-sm font-bold ${selectedMethod === 'pagomovil' ? 'text-[#CF142B]' : 'text-white/80'}`}
            >
              Pago Móvil
            </p>
            <p className="text-white/50 text-[10px] sm:text-xs hidden sm:block">Venezuela</p>
          </button>
        </div>

        {/* Formularios */}
        <div
          className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border-2 overflow-hidden"
          style={{
            borderColor:
              selectedMethod === 'binance'
                ? '#F0B90B'
                : selectedMethod === 'payu'
                  ? '#00A0AF'
                  : '#CF142B',
          }}
        >
          {/* ── BINANCE ────────────────────────────── */}
          {selectedMethod === 'binance' && (
            <div>
              {/* Header */}
              <div className="bg-linear-to-r from-[#181a20] to-[#2b2f36] px-6 py-5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-[#F0B90B]/20 border-2 border-[#F0B90B] flex items-center justify-center shrink-0">
                  <svg className="w-7 h-7" viewBox="0 0 126.61 126.61" fill="none">
                    <path
                      d="M38.73 53.2 63.3 28.64l24.59 24.59 14.3-14.31L63.3 0 24.43 38.9l14.3 14.3zM0 63.31l14.3-14.31 14.31 14.31-14.31 14.3L0 63.31zm38.73 10.1L63.3 98l24.59-24.58 14.31 14.29-14.31 14.3L63.3 126.61l-38.88-38.9-14.3-14.3 14.3-14.3h.01zM98 63.31l14.3-14.31 14.31 14.31-14.31 14.3L98 63.31zm-19.85-.01h.01L63.3 48.44 52.29 59.46l-1.24 1.23-2.54 2.54 1.24 1.24.01.01L63.3 78.17l14.86-14.86.01-.01-.02-.02v.02z"
                      fill="#F0B90B"
                    />
                  </svg>
                </div>
                <div>
                  <h2 className="text-white text-xl font-bold">Pago con Binance Pay / USDT</h2>
                  <p className="text-white/60 text-sm">Envía USDT y adjunta comprobante</p>
                </div>
                <Badge className="ml-auto bg-[#F0B90B]/20 text-[#F0B90B] border border-[#F0B90B]/40 shrink-0">
                  Sin comisión
                </Badge>
              </div>

              <form onSubmit={handleBinanceSubmit} className="p-6 space-y-5">
                {/* Red / Network */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Red de Pago
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {BINANCE_NETWORKS.map((net) => (
                      <button
                        key={net.value}
                        type="button"
                        onClick={() => setBinanceForm((f) => ({ ...f, network: net.value }))}
                        className={`py-2.5 px-3 rounded-lg text-sm font-semibold border-2 transition-all cursor-pointer ${
                          binanceForm.network === net.value
                            ? 'border-[#F0B90B] bg-[#F0B90B]/10 text-[#B8860B]'
                            : 'border-gray-200 bg-white text-gray-600 hover:border-[#F0B90B]/50'
                        }`}
                      >
                        {net.value}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dirección de billetera */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Dirección de Billetera ({binanceForm.network})
                  </label>
                  <div className="flex gap-2">
                    <div className="flex-1 bg-gray-50 border-2 border-gray-200 rounded-lg px-4 py-3 font-mono text-sm text-gray-700 break-all select-all">
                      {selectedNetwork?.address}
                    </div>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard.writeText(selectedNetwork?.address || '')}
                      className="shrink-0 px-4 py-3 bg-[#F0B90B] hover:bg-[#d4a10a] text-black font-semibold rounded-lg transition-all text-sm"
                    >
                      Copiar
                    </button>
                  </div>
                  <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1">
                    <svg className="w-3.5 h-3.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Asegúrate de usar la red correcta {binanceForm.network}. Fondos enviados a la
                    red incorrecta serán perdidos.
                  </p>
                </div>

                {/* Monto */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Monto a Recargar (USDT)
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-3">
                    {PRESET_AMOUNTS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setBinanceForm((f) => ({ ...f, amount: amt }))}
                        className={`py-2 rounded-lg text-sm font-semibold border-2 transition-all cursor-pointer ${
                          binanceForm.amount === amt
                            ? 'border-[#F0B90B] bg-[#F0B90B]/10 text-[#B8860B]'
                            : 'border-gray-200 bg-white text-gray-600 hover:border-[#F0B90B]/50'
                        }`}
                      >
                        ${amt}
                      </button>
                    ))}
                  </div>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-semibold text-sm">
                      $
                    </span>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      placeholder="0.00"
                      value={binanceForm.amount}
                      onChange={(e) => setBinanceForm((f) => ({ ...f, amount: e.target.value }))}
                      required
                      className="w-full pl-8 pr-16 py-3 border-2 border-gray-200 rounded-lg text-gray-900 focus:border-[#F0B90B] focus:outline-none transition-colors"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-semibold">
                      USDT
                    </span>
                  </div>
                </div>

                {/* Hash de transacción */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Hash / ID de Transacción
                  </label>
                  <input
                    type="text"
                    placeholder="0x1a2b3c4d5e6f..."
                    value={binanceForm.txHash}
                    onChange={(e) => setBinanceForm((f) => ({ ...f, txHash: e.target.value }))}
                    required
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg font-mono text-sm text-gray-900 focus:border-[#F0B90B] focus:outline-none transition-colors"
                  />
                </div>

                {/* Comprobante */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Comprobante de Pago (Screenshot)
                  </label>
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 hover:border-[#F0B90B] transition-all">
                    {binanceForm.proof ? (
                      <div className="text-center">
                        <svg
                          className="w-8 h-8 text-[#F0B90B] mx-auto mb-2"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                        <p className="text-sm text-gray-700 font-medium">
                          {binanceForm.proof.name}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">Click para cambiar</p>
                      </div>
                    ) : (
                      <div className="text-center">
                        <svg
                          className="w-8 h-8 text-gray-400 mx-auto mb-2"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                        <p className="text-sm text-gray-500">Arrastra o haz click para subir</p>
                        <p className="text-xs text-gray-400 mt-0.5">PNG, JPG hasta 5MB</p>
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        setBinanceForm((f) => ({ ...f, proof: file }));
                      }}
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-[#F0B90B] hover:bg-[#d4a10a] disabled:opacity-60 text-black font-bold py-3.5 rounded-xl transition-all text-base shadow-lg hover:shadow-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                      Procesando...
                    </>
                  ) : (
                    <>
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      Confirmar Pago con Binance
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* ── PAYU ─────────────────────────────── */}
          {selectedMethod === 'payu' && (
            <div>
              {/* Header */}
              <div className="bg-linear-to-r from-[#006570] to-[#00A0AF] px-6 py-5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-white/10 border-2 border-white/40 flex items-center justify-center shrink-0">
                  <svg className="w-8 h-8" viewBox="0 0 60 60" fill="none">
                    <rect width="60" height="60" rx="8" fill="#00A0AF" />
                    <text
                      x="5"
                      y="37"
                      fill="white"
                      fontSize="20"
                      fontWeight="bold"
                      fontFamily="Arial"
                    >
                      Pay
                    </text>
                    <text
                      x="35"
                      y="37"
                      fill="#FFD100"
                      fontSize="20"
                      fontWeight="bold"
                      fontFamily="Arial"
                    >
                      U
                    </text>
                  </svg>
                </div>
                <div>
                  <h2 className="text-white text-xl font-bold">Pago con Tarjeta</h2>
                  <p className="text-white/60 text-sm">Crédito o débito — procesado por PayU</p>
                </div>
                <Badge className="ml-auto bg-white/10 text-white/80 border border-white/20 shrink-0 hidden sm:flex">
                  🔒 Pago Seguro
                </Badge>
              </div>

              <form onSubmit={handleCardSubmit} className="p-6 space-y-5">
                {/* Monto */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Monto a Recargar (USD)
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-3">
                    {PRESET_AMOUNTS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setPayuForm((f) => ({ ...f, amount: amt }))}
                        className={`py-2 rounded-lg text-sm font-semibold border-2 transition-all cursor-pointer ${
                          payuForm.amount === amt
                            ? 'border-[#00A0AF] bg-[#00A0AF]/10 text-[#006570]'
                            : 'border-gray-200 bg-white text-gray-600 hover:border-[#00A0AF]/50'
                        }`}
                      >
                        ${amt}
                      </button>
                    ))}
                  </div>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-semibold text-sm">
                      $
                    </span>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      placeholder="0.00"
                      value={payuForm.amount}
                      onChange={(e) => setPayuForm((f) => ({ ...f, amount: e.target.value }))}
                      required
                      className="w-full pl-8 pr-14 py-3 border-2 border-gray-200 rounded-lg text-gray-900 focus:border-[#00A0AF] focus:outline-none transition-colors"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-semibold">
                      USD
                    </span>
                  </div>
                </div>

                {/* Métodos de pago aceptados */}
                <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-lg px-4 py-3">
                  <div className="flex gap-2 items-center">
                    <svg className="h-6 w-auto" viewBox="0 0 48 30" fill="none">
                      <rect width="48" height="30" rx="4" fill="#EB001B" opacity=".15" />
                      <circle cx="18" cy="15" r="9" fill="#EB001B" />
                      <circle cx="30" cy="15" r="9" fill="#F79E1B" />
                      <path d="M24 8.5a9 9 0 0 1 0 13A9 9 0 0 1 24 8.5z" fill="#FF5F00" />
                    </svg>
                    <svg className="h-6 w-auto" viewBox="0 0 48 30" fill="none">
                      <rect width="48" height="30" rx="4" fill="#1A1F71" />
                      <text
                        x="8"
                        y="21"
                        fill="white"
                        fontSize="14"
                        fontWeight="bold"
                        fontFamily="Arial"
                      >
                        VISA
                      </text>
                    </svg>
                  </div>
                  <p className="text-gray-600 text-xs flex-1">
                    Serás redirigido a la página segura de PayU para completar el pago. No
                    almacenamos datos de tarjeta.
                  </p>
                </div>

                {/* Error message */}
                {payuError && (
                  <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                    <svg
                      className="w-4 h-4 text-red-500 shrink-0"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <p className="text-red-700 text-sm">{payuError}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-linear-to-r from-[#00A0AF] to-[#006570] hover:from-[#006570] hover:to-[#004a52] disabled:opacity-60 text-white font-bold py-3.5 rounded-xl transition-all text-base shadow-lg hover:shadow-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Redirigiendo a PayU...
                    </>
                  ) : (
                    <>
                      <svg
                        className="w-5 h-5"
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
                      Continuar al Pago con Tarjeta
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* ── PAGO MÓVIL ─────────────────────────── */}
          {selectedMethod === 'pagomovil' && (
            <div>
              {/* Header */}
              <div
                className="px-6 py-5 flex items-center gap-4"
                style={{ background: 'linear-gradient(135deg, #003893 0%, #CF142B 100%)' }}
              >
                <div className="w-12 h-12 rounded-full bg-white/15 border-2 border-white/40 flex items-center justify-center shrink-0 overflow-hidden">
                  <div className="w-full h-full flex flex-col">
                    <div className="flex-1 bg-[#CF142B]" />
                    <div className="flex-1 bg-[#FFD100]" />
                    <div className="flex-1 bg-[#003893]" />
                  </div>
                </div>
                <div>
                  <h2 className="text-white text-xl font-bold">Pago Móvil Interoperable</h2>
                  <p className="text-white/70 text-sm">Transferencia bancaria venezolana</p>
                </div>
                <Badge className="ml-auto bg-white/10 text-white border border-white/20 shrink-0 hidden sm:flex">
                  🇻🇪 Venezuela
                </Badge>
              </div>

              {/* Datos del receptor */}
              <div className="mx-6 mt-5 bg-linear-to-r from-[#003893]/5 to-[#CF142B]/5 border-2 border-dashed border-gray-300 rounded-xl p-4">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">
                  Datos para realizar el pago
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-white rounded-lg px-4 py-3 border border-gray-200">
                    <p className="text-[10px] text-gray-400 uppercase font-semibold tracking-wider">
                      Banco
                    </p>
                    <p className="text-gray-900 font-bold text-sm mt-0.5">Banesco</p>
                  </div>
                  <div className="bg-white rounded-lg px-4 py-3 border border-gray-200">
                    <p className="text-[10px] text-gray-400 uppercase font-semibold tracking-wider">
                      Cédula / RIF
                    </p>
                    <p className="text-gray-900 font-bold text-sm font-mono mt-0.5">V-12.345.678</p>
                  </div>
                  <div className="bg-white rounded-lg px-4 py-3 border border-gray-200">
                    <p className="text-[10px] text-gray-400 uppercase font-semibold tracking-wider">
                      Teléfono
                    </p>
                    <p className="text-gray-900 font-bold text-sm font-mono mt-0.5">
                      0414-XXX-XXXX
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handlePagoMovilSubmit} className="p-6 space-y-5">
                {/* Banco */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Tu Banco Emisor
                  </label>
                  <select
                    value={pagoMovilForm.bank}
                    onChange={(e) => setPagoMovilForm((f) => ({ ...f, bank: e.target.value }))}
                    required
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg text-gray-900 bg-white focus:border-[#CF142B] focus:outline-none transition-colors appearance-none"
                    style={{
                      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236b7280'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E")`,
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'right 12px center',
                      backgroundSize: '20px',
                    }}
                  >
                    {VENEZUELAN_BANKS.map((bank) => (
                      <option key={bank} value={bank}>
                        {bank}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Cédula + Teléfono */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Cédula de Identidad
                    </label>
                    <div className="flex">
                      <select className="px-3 py-3 border-2 border-r-0 border-gray-200 rounded-l-lg text-gray-600 bg-gray-50 text-sm focus:border-[#CF142B] focus:outline-none transition-colors">
                        <option>V-</option>
                        <option>E-</option>
                        <option>J-</option>
                      </select>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="12345678"
                        value={pagoMovilForm.cedula}
                        onChange={(e) =>
                          setPagoMovilForm((f) => ({
                            ...f,
                            cedula: e.target.value.replace(/\D/g, '').slice(0, 9),
                          }))
                        }
                        required
                        className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-r-lg font-mono text-gray-900 focus:border-[#CF142B] focus:outline-none transition-colors"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Número de Teléfono
                    </label>
                    <div className="flex">
                      <select className="px-2 py-3 border-2 border-r-0 border-gray-200 rounded-l-lg text-gray-600 bg-gray-50 text-sm focus:border-[#CF142B] focus:outline-none transition-colors">
                        <option>0412</option>
                        <option>0414</option>
                        <option>0416</option>
                        <option>0424</option>
                        <option>0426</option>
                      </select>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="1234567"
                        value={pagoMovilForm.phone}
                        onChange={(e) =>
                          setPagoMovilForm((f) => ({
                            ...f,
                            phone: e.target.value.replace(/\D/g, '').slice(0, 7),
                          }))
                        }
                        required
                        maxLength={7}
                        className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-r-lg font-mono text-gray-900 focus:border-[#CF142B] focus:outline-none transition-colors"
                      />
                    </div>
                  </div>
                </div>

                {/* Monto */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Monto Enviado (Bs.D)
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-sm">
                      Bs.
                    </span>
                    <input
                      type="number"
                      min="1"
                      placeholder="0.00"
                      value={pagoMovilForm.amount}
                      onChange={(e) => setPagoMovilForm((f) => ({ ...f, amount: e.target.value }))}
                      required
                      className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-lg text-gray-900 focus:border-[#CF142B] focus:outline-none transition-colors"
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    Ingresa el monto exacto que enviaste para verificación.
                  </p>
                </div>

                {/* Número de referencia */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Número de Referencia
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Ej: 123456789012"
                    value={pagoMovilForm.reference}
                    onChange={(e) =>
                      setPagoMovilForm((f) => ({
                        ...f,
                        reference: e.target.value.replace(/\D/g, '').slice(0, 12),
                      }))
                    }
                    required
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg font-mono text-gray-900 focus:border-[#CF142B] focus:outline-none transition-colors"
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    Número de operación que aparece en tu comprobante.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full disabled:opacity-60 text-white font-bold py-3.5 rounded-xl transition-all text-base shadow-lg hover:shadow-xl flex items-center justify-center gap-2 cursor-pointer"
                  style={{ background: 'linear-gradient(135deg, #003893 0%, #CF142B 100%)' }}
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Verificando...
                    </>
                  ) : (
                    <>
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
                        />
                      </svg>
                      Confirmar Pago Móvil
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Info de soporte */}
        <p className="text-center text-white/40 text-xs mt-6 pb-4">
          ¿Problemas con tu recarga? Contacta soporte vía WhatsApp o Telegram 24/7.
        </p>
      </main>
    </div>
  );
}
