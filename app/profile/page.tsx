'use client';

import { useState, useRef } from 'react';
import Image from 'next/image';
import { ProtectedRoute } from '@/components/providers/protected-route';
import { useAuthStore } from '@/lib/store/auth-store';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { showToast } from '@/lib/utils/toast';
import { supabase } from '@/src/infrastructure/config/supabase';

export default function ProfilePage() {
  return (
    <ProtectedRoute>
      <ProfileContent />
    </ProtectedRoute>
  );
}

function ProfileContent() {
  const { user, setUser } = useAuthStore();
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Estados para el formulario
  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phoneNumber: user?.phoneNumber || '',
    username: user?.username || '',
  });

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

    // Validar tipo de archivo
    if (!file.type.startsWith('image/')) {
      showToast.error('Solo se permiten imágenes');
      return;
    }

    // Validar tamaño (2MB)
    if (file.size > 2 * 1024 * 1024) {
      showToast.error('La imagen no debe superar 2MB');
      return;
    }

    setIsUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `avatar.${fileExt}`;
      const filePath = `${user?.id}/${fileName}`;

      // Eliminar avatar anterior si existe
      if (user?.profileImage) {
        const oldPath = user.profileImage.split('/').slice(-2).join('/');
        await supabase.storage.from('avatars').remove([oldPath]);
      }

      // Subir nuevo avatar
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Obtener URL pública
      const {
        data: { publicUrl },
      } = supabase.storage.from('avatars').getPublicUrl(filePath);

      // Actualizar en la base de datos
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', user?.id);

      if (updateError) throw updateError;

      // Actualizar el store local
      if (user) {
        setUser({ ...user, profileImage: publicUrl });
      }

      showToast.success('Foto de perfil actualizada');
    } catch (error) {
      console.error('Error al subir avatar:', error);
      showToast.error('Error al actualizar la foto');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      // Actualizar en Supabase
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

      // Actualizar el store local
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
      console.error('Error al actualizar perfil:', error);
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

  const getInitials = () => {
    const first = user?.firstName?.charAt(0) || '';
    const last = user?.lastName?.charAt(0) || '';
    return `${first}${last}`.toUpperCase();
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Fondo con imagen */}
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

      <div className="container mx-auto px-4 py-4 max-w-6xl">
        {/* Header con botón de volver */}
        <div className="mb-4">
          <Button
            onClick={() => router.push('/home')}
            variant="outline"
            size="sm"
            className="bg-white/90 hover:bg-white border-2 border-purple-600 text-purple-700 font-semibold"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
            Volver al Juego
          </Button>
        </div>

        {/* Card Principal de Perfil */}
        <Card className="bg-white/95 backdrop-blur-sm shadow-2xl border-2 border-purple-200">
          <CardHeader className="text-center pb-3 pt-4">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              {/* Avatar y nombre */}
              <div className="flex items-center gap-4">
                {/* Avatar */}
                <div className="relative group">
                  <Avatar
                    className="w-20 h-20 md:w-24 md:h-24 border-4 border-purple-500 shadow-lg cursor-pointer"
                    onClick={handleAvatarClick}
                  >
                    <AvatarImage src={user?.profileImage} alt={getInitials()} />
                    <AvatarFallback className="bg-linear-to-br from-purple-500 via-pink-500 to-rose-500 text-white text-2xl font-bold">
                      {getInitials()}
                    </AvatarFallback>
                  </Avatar>

                  {/* Overlay para cambiar foto */}
                  <button
                    onClick={handleAvatarClick}
                    disabled={isUploading}
                    className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    {isUploading ? (
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                    ) : (
                      <svg
                        className="w-6 h-6 text-white"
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

                <div className="text-left">
                  <CardTitle className="text-2xl font-bold text-purple-900">
                    {user?.firstName} {user?.lastName}
                  </CardTitle>
                  <CardDescription className="text-sm mt-1">
                    {user?.username ? `@${user.username}` : user?.email}
                  </CardDescription>
                </div>
              </div>

              {/* Badge de saldo */}
              <Badge className="bg-linear-to-r from-green-500 to-emerald-600 text-white text-lg px-6 py-2 whitespace-nowrap">
                Saldo: ${user?.balance?.toLocaleString('es-CO') || 0}
              </Badge>
            </div>
          </CardHeader>

          <Separator className="my-2" />

          <CardContent className="space-y-4 py-4">
            {/* Grid de 2 columnas */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Columna 1: Información Personal */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-bold text-purple-900">Información Personal</h3>
                  {!isEditing && (
                    <Button
                      onClick={() => setIsEditing(true)}
                      size="sm"
                      className="bg-purple-600 hover:bg-purple-700"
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
                        <Label className="text-xs text-gray-600">Nombre</Label>
                        <p className="text-sm font-medium text-gray-900">{user?.firstName}</p>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs text-gray-600">Apellido</Label>
                        <p className="text-sm font-medium text-gray-900">{user?.lastName}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs text-gray-600">Teléfono</Label>
                        <p className="text-sm font-medium text-gray-900">
                          {user?.phoneNumber || 'No especificado'}
                        </p>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs text-gray-600">Usuario</Label>
                        <p className="text-sm font-medium text-gray-900">
                          {user?.username || 'No especificado'}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="firstName" className="text-xs">
                          Nombre *
                        </Label>
                        <Input
                          id="firstName"
                          name="firstName"
                          value={formData.firstName}
                          onChange={handleInputChange}
                          required
                          className="border-2 border-purple-200 focus:border-purple-500 h-9 text-sm"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label htmlFor="lastName" className="text-xs">
                          Apellido *
                        </Label>
                        <Input
                          id="lastName"
                          name="lastName"
                          value={formData.lastName}
                          onChange={handleInputChange}
                          required
                          className="border-2 border-purple-200 focus:border-purple-500 h-9 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="phoneNumber" className="text-xs">
                          Teléfono *
                        </Label>
                        <Input
                          id="phoneNumber"
                          name="phoneNumber"
                          type="tel"
                          value={formData.phoneNumber}
                          onChange={handleInputChange}
                          required
                          className="border-2 border-purple-200 focus:border-purple-500 h-9 text-sm"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label htmlFor="username" className="text-xs">
                          Usuario
                        </Label>
                        <Input
                          id="username"
                          name="username"
                          value={formData.username}
                          onChange={handleInputChange}
                          placeholder="@usuario"
                          className="border-2 border-purple-200 focus:border-purple-500 h-9 text-sm"
                        />
                      </div>
                    </div>

                    <div className="flex gap-2 justify-end pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleCancel}
                        disabled={isSaving}
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="submit"
                        size="sm"
                        disabled={isSaving}
                        className="bg-purple-600 hover:bg-purple-700"
                      >
                        {isSaving ? (
                          <>
                            <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-2"></div>
                            Guardando...
                          </>
                        ) : (
                          'Guardar'
                        )}
                      </Button>
                    </div>
                  </form>
                )}
              </div>

              {/* Columna 2: Información de la Cuenta y Seguridad */}
              <div className="space-y-4">
                {/* Información de la Cuenta */}
                <div>
                  <h3 className="text-lg font-bold text-purple-900 mb-3">
                    Información de la Cuenta
                  </h3>
                  <div className="space-y-3 bg-gray-50 p-3 rounded-lg">
                    <div className="space-y-1">
                      <Label className="text-xs text-gray-600">Email (No editable)</Label>
                      <p className="text-sm font-medium text-gray-900">{user?.email}</p>
                      <p className="text-xs text-gray-500 italic">
                        Contacta a soporte para cambiar tu email
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs text-gray-600">Tipo de Documento</Label>
                        <p className="text-sm font-medium text-gray-900">{user?.documentType}</p>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs text-gray-600">Número de Documento</Label>
                        <p className="text-sm font-medium text-gray-900">{user?.documentNumber}</p>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs text-gray-600">Miembro desde</Label>
                      <p className="text-sm font-medium text-gray-900">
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

                {/* Seguridad */}
                <div>
                  <h3 className="text-lg font-bold text-purple-900 mb-3">Seguridad</h3>
                  <Button
                    onClick={() => showToast.info('Funcionalidad en desarrollo')}
                    variant="outline"
                    size="sm"
                    className="border-2 border-purple-200 hover:bg-purple-50 w-full"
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
                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                      />
                    </svg>
                    Cambiar Contraseña
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
