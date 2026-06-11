'use client';

import { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ProtectedRoute } from '@/components/providers/protected-route';
import { useAuthStore } from '@/lib/store/auth-store';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { OptimizedAvatar } from '@/components/home/optimized-avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { formatCurrency } from '@/lib/utils/currency';
import { PasswordInput } from '@/components/ui/password-input';
import { showToast } from '@/lib/utils/toast';
import { supabase } from '@/src/infrastructure/config/supabase';
import { Navbar } from '@/components/home/navbar';
import { BetHistory } from '@/components/profile/bet-history';
import {
  changePasswordSchema,
  type ChangePasswordInput,
} from '@/lib/validations/change-password.schema';

export default function ProfilePage() {
  return (
    <ProtectedRoute>
      <ProfileContent />
    </ProtectedRoute>
  );
}

function ProfileContent() {
  const { user, setUser, logout } = useAuthStore();
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isPasswordFormOpen, setIsPasswordFormOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phoneNumber: user?.phoneNumber || '',
    username: user?.username || '',
  });

  const {
    register: registerPassword,
    handleSubmit: handleSubmitPassword,
    formState: { errors: passwordErrors },
    watch: watchPassword,
    reset: resetPasswordForm,
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    mode: 'onBlur',
  });

  const newPasswordValue = watchPassword('newPassword');

  const passwordRequirements = [
    { label: 'Mínimo 8 caracteres', met: (newPasswordValue?.length ?? 0) >= 8 },
    { label: 'Una mayúscula', met: /[A-Z]/.test(newPasswordValue || '') },
    { label: 'Una minúscula', met: /[a-z]/.test(newPasswordValue || '') },
    { label: 'Un número', met: /[0-9]/.test(newPasswordValue || '') },
    { label: 'Un carácter especial', met: /[^A-Za-z0-9]/.test(newPasswordValue || '') },
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast.error('Solo se permiten imágenes');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      showToast.error('La imagen no debe superar 2MB');
      return;
    }

    setIsUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `avatar.${fileExt}`;
      const filePath = `${user?.id}/${fileName}`;

      if (user?.profileImage) {
        const oldPath = user.profileImage.split('/').slice(-2).join('/');
        await supabase.storage.from('avatars').remove([oldPath]);
      }

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from('avatars').getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', user?.id);

      if (updateError) throw updateError;

      if (user) {
        setUser({ ...user, profileImage: `${publicUrl}?v=${Date.now()}` });
      }

      showToast.success('Foto de perfil actualizada');
    } catch {
      showToast.error('Error al actualizar la foto');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          first_name: formData.firstName,
          last_name: formData.lastName,
          phone_number: formData.phoneNumber,
          username: formData.username || null,
        })
        .eq('id', user?.id);

      if (error) throw error;

      if (user) {
        setUser({
          ...user,
          firstName: formData.firstName,
          lastName: formData.lastName,
          phoneNumber: formData.phoneNumber,
          username: formData.username,
        });
      }

      showToast.success('Perfil actualizado correctamente');
      setIsEditing(false);
    } catch (error) {
      showToast.error(error instanceof Error ? error.message : 'Error al actualizar el perfil');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
      phoneNumber: user?.phoneNumber || '',
      username: user?.username || '',
    });
    setIsEditing(false);
  };

  const onChangePassword = async (data: ChangePasswordInput) => {
    if (!user?.email) {
      showToast.error('No se pudo identificar el usuario');
      return;
    }

    setIsChangingPassword(true);

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: data.currentPassword,
      });

      if (signInError) {
        showToast.error('La contraseña actual es incorrecta');
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: data.newPassword,
      });

      if (updateError) {
        showToast.error(updateError.message || 'Error al cambiar la contraseña');
        return;
      }

      showToast.success('Contraseña cambiada correctamente', 'Inicia sesión de nuevo');
      resetPasswordForm();
      setIsPasswordFormOpen(false);

      logout();
      await supabase.auth.signOut();
      router.push('/');
      return;
    } catch (error) {
      showToast.error(error instanceof Error ? error.message : 'Error al cambiar la contraseña');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleCancelPasswordChange = () => {
    resetPasswordForm();
    setIsPasswordFormOpen(false);
  };

  const getInitials = () => {
    const first = user?.firstName?.charAt(0) || '';
    const last = user?.lastName?.charAt(0) || '';
    return `${first}${last}`.toUpperCase();
  };

  const balanceUsd = user?.balance || 0;
  const balanceVes = user?.balance_ves || 0;
  const formattedBalanceUsd = formatCurrency(balanceUsd, 'USD');
  const formattedBalanceVes = formatCurrency(balanceVes, 'VES');

  return (
    <div className="relative min-h-screen bg-gradient-subtle">
      <Navbar />

      <div className="container mx-auto px-4 py-6 max-w-5xl">
        <Button
          onClick={() => router.back()}
          size="sm"
          className="border border-white/30 bg-transparent text-white hover:bg-white/10 mb-4"
        >
          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 19l-7-7m0 0l7-7m-7 7h18"
            />
          </svg>
          Volver
        </Button>

        <h1 className="sr-only">Mi Perfil - LotoPetsPlay</h1>

        <Card className="bg-white/10 backdrop-blur-md border border-white/20 shadow-2xl rounded-2xl mb-6">
          <CardHeader className="pb-4 pt-6 px-4 md:px-6">
            <div className="flex flex-col items-center text-center gap-4">
              <div className="relative group cursor-pointer" onClick={handleAvatarClick}>
                <OptimizedAvatar
                  src={user?.profileImage}
                  alt={getInitials()}
                  fallback={getInitials()}
                  size={112}
                  className="border-4 border-white/30 shadow-xl"
                  fallbackClassName="bg-linear-to-br from-purple-500 via-pink-500 to-rose-500 text-white text-2xl md:text-3xl font-bold"
                />

                <div className="absolute inset-0 hidden md:flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                  {isUploading ? (
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" />
                  ) : (
                    <svg
                      className="w-8 h-8 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                  )}
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAvatarClick();
                  }}
                  disabled={isUploading}
                  className="absolute -bottom-1 -right-1 md:hidden flex items-center justify-center size-8 bg-white/20 hover:bg-white/30 rounded-full border border-white/40 shadow-lg transition-colors backdrop-blur-sm"
                >
                  {isUploading ? (
                    <div className="animate-spin rounded-full size-4 border-2 border-white border-t-transparent" />
                  ) : (
                    <svg
                      className="size-4 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                  )}
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>

              <div className="flex flex-col items-center gap-1">
                <CardTitle className="text-xl md:text-2xl font-bold text-white">
                  {user?.firstName} {user?.lastName}
                </CardTitle>
                <CardDescription className="text-sm text-white/70">
                  {user?.username ? `@${user.username}` : user?.email}
                </CardDescription>
                <div className="mt-3 flex flex-col items-stretch gap-2 text-sm w-full max-w-xs">
                  <button
                    type="button"
                    onClick={() => router.push('/recharge')}
                    aria-label="Recargar saldo en USD"
                    className="group flex items-center justify-between gap-3 rounded-lg px-3 py-2 border bg-green-500/10 border-green-500/30 hover:bg-green-500/20 hover:border-green-400 transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-white/60 text-xs font-semibold">USD</span>
                      <span className="text-green-400 font-bold">{formattedBalanceUsd}</span>
                    </div>
                    <div className="flex items-center gap-1 text-green-400/70 group-hover:text-green-400 transition-colors">
                      <span className="text-[10px] font-semibold uppercase tracking-wide">
                        Recargar
                      </span>
                      <svg
                        className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5l7 7-7 7"
                        />
                      </svg>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push('/recharge')}
                    aria-label="Recargar saldo en VES"
                    className="group flex items-center justify-between gap-3 rounded-lg px-3 py-2 border bg-blue-500/10 border-blue-500/30 hover:bg-blue-500/20 hover:border-blue-400 transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-white/60 text-xs font-semibold">VES</span>
                      <span className="text-blue-400 font-bold">{formattedBalanceVes}</span>
                    </div>
                    <div className="flex items-center gap-1 text-blue-400/70 group-hover:text-blue-400 transition-colors">
                      <span className="text-[10px] font-semibold uppercase tracking-wide">
                        Recargar
                      </span>
                      <svg
                        className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5l7 7-7 7"
                        />
                      </svg>
                    </div>
                  </button>
                </div>
              </div>

              <Badge className="bg-green-500/20 text-green-400 border border-green-500/30 text-xs font-semibold px-3 py-1">
                Mayor de edad
              </Badge>
            </div>
          </CardHeader>

          <Separator className="bg-white/10" />

          <CardContent className="p-4 md:p-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-white">Información Personal</h2>
                  {!isEditing && (
                    <Button
                      onClick={() => setIsEditing(true)}
                      size="sm"
                      className="bg-purple-600 hover:bg-purple-700 text-white"
                    >
                      <svg
                        className="w-3 h-3 mr-1"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                        />
                      </svg>
                      Editar
                    </Button>
                  )}
                </div>

                {!isEditing ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs text-white/60">Nombre</Label>
                        <p className="text-sm font-medium text-white">{user?.firstName}</p>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-white/60">Apellido</Label>
                        <p className="text-sm font-medium text-white">{user?.lastName}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs text-white/60">Teléfono</Label>
                        <p className="text-sm font-medium text-white">
                          {user?.phoneNumber || 'No especificado'}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-white/60">Usuario</Label>
                        <p className="text-sm font-medium text-white">
                          {user?.username || 'No especificado'}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="firstName" className="text-xs text-white/80">
                          Nombre *
                        </Label>
                        <Input
                          id="firstName"
                          name="firstName"
                          value={formData.firstName}
                          onChange={handleInputChange}
                          required
                          className="bg-white/10 border-white/20 text-white placeholder:text-white/40 h-9 text-sm focus:border-purple-500 focus:ring-purple-500/20"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="lastName" className="text-xs text-white/80">
                          Apellido *
                        </Label>
                        <Input
                          id="lastName"
                          name="lastName"
                          value={formData.lastName}
                          onChange={handleInputChange}
                          required
                          className="bg-white/10 border-white/20 text-white placeholder:text-white/40 h-9 text-sm focus:border-purple-500 focus:ring-purple-500/20"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="phoneNumber" className="text-xs text-white/80">
                          Teléfono *
                        </Label>
                        <Input
                          id="phoneNumber"
                          name="phoneNumber"
                          type="tel"
                          value={formData.phoneNumber}
                          onChange={handleInputChange}
                          required
                          className="bg-white/10 border-white/20 text-white placeholder:text-white/40 h-9 text-sm focus:border-purple-500 focus:ring-purple-500/20"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="username" className="text-xs text-white/80">
                          Usuario
                        </Label>
                        <Input
                          id="username"
                          name="username"
                          value={formData.username}
                          onChange={handleInputChange}
                          placeholder="@usuario"
                          className="bg-white/10 border-white/20 text-white placeholder:text-white/40 h-9 text-sm focus:border-purple-500 focus:ring-purple-500/20"
                        />
                      </div>
                    </div>
                    <div className="flex gap-2 justify-end pt-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleCancel}
                        disabled={isSaving}
                        className="border border-white/30 bg-transparent text-white hover:bg-white/10"
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="submit"
                        size="sm"
                        disabled={isSaving}
                        className="bg-purple-600 hover:bg-purple-700 text-white"
                      >
                        {isSaving ? (
                          <>
                            <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-2" />
                            Guardando...
                          </>
                        ) : (
                          'Guardar'
                        )}
                      </Button>
                    </div>
                  </form>
                )}

                <Separator className="bg-white/10" />

                <div>
                  <h2 className="text-lg font-bold text-white mb-3">Seguridad</h2>
                  {!isPasswordFormOpen ? (
                    <Button
                      onClick={() => setIsPasswordFormOpen(true)}
                      size="sm"
                      className="border border-white/30 bg-transparent text-white hover:bg-white/10 w-full"
                    >
                      <svg className="w-4 h-4 fill-none stroke-currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                        />
                      </svg>
                      Cambiar Contraseña
                    </Button>
                  ) : (
                    <form
                      onSubmit={handleSubmitPassword(onChangePassword)}
                      className="space-y-3 bg-white/5 p-4 rounded-xl border border-white/10"
                    >
                      <PasswordInput
                        label="Contraseña actual"
                        {...registerPassword('currentPassword')}
                        error={passwordErrors.currentPassword?.message}
                        className="bg-white/10 border-white/20 text-white placeholder:text-white/40"
                        labelClassName="text-white/80"
                        autoComplete="current-password"
                        disabled={isChangingPassword}
                      />

                      <div>
                        <PasswordInput
                          label="Nueva contraseña"
                          {...registerPassword('newPassword')}
                          error={passwordErrors.newPassword?.message}
                          className="bg-white/10 border-white/20 text-white placeholder:text-white/40"
                          labelClassName="text-white/80"
                          autoComplete="new-password"
                          disabled={isChangingPassword}
                        />

                        {newPasswordValue && (
                          <div className="mt-2 bg-white/5 rounded-lg p-3 border border-white/10">
                            <p className="text-xs font-medium text-white/60 mb-2">Requisitos:</p>
                            <ul className="space-y-1">
                              {passwordRequirements.map((req, index) => (
                                <li
                                  key={index}
                                  className={`text-xs flex items-center gap-1.5 ${
                                    req.met ? 'text-green-400' : 'text-white/40'
                                  }`}
                                >
                                  <span className="size-3 inline-flex items-center justify-center">
                                    {req.met ? '✓' : '○'}
                                  </span>
                                  {req.label}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      <PasswordInput
                        label="Confirmar nueva contraseña"
                        {...registerPassword('confirmPassword')}
                        error={passwordErrors.confirmPassword?.message}
                        className="bg-white/10 border-white/20 text-white placeholder:text-white/40"
                        labelClassName="text-white/80"
                        autoComplete="new-password"
                        disabled={isChangingPassword}
                      />

                      <div className="flex gap-2 pt-1">
                        <Button
                          type="button"
                          onClick={handleCancelPasswordChange}
                          size="sm"
                          variant="ghost"
                          disabled={isChangingPassword}
                          className="text-white/70 hover:text-white hover:bg-white/10"
                        >
                          Cancelar
                        </Button>
                        <Button
                          type="submit"
                          size="sm"
                          disabled={isChangingPassword}
                          className="bg-purple-600 hover:bg-purple-700 text-white"
                        >
                          {isChangingPassword ? (
                            <>
                              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-2" />
                              Cambiando...
                            </>
                          ) : (
                            'Actualizar'
                          )}
                        </Button>
                      </div>
                    </form>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="text-lg font-bold text-white">Información de la Cuenta</h2>
                <div className="space-y-3 bg-white/5 p-4 rounded-xl border border-white/10">
                  <div className="space-y-1">
                    <Label className="text-xs text-white/60">Email</Label>
                    <p className="text-sm font-medium text-white">{user?.email}</p>
                    <p className="text-xs text-white/40 italic">
                      Contacto a soporte para cambiar tu email
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-white/60">Tipo de Documento</Label>
                      <p className="text-sm font-medium text-white">{user?.documentType}</p>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-white/60">N° de Documento</Label>
                      <p className="text-sm font-medium text-white">{user?.documentNumber}</p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs text-white/60">Miembro desde</Label>
                    <p className="text-sm font-medium text-white">
                      {user?.createdAt
                        ? new Date(user.createdAt).toLocaleDateString('es-CO', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })
                        : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <BetHistory />
      </div>
    </div>
  );
}
