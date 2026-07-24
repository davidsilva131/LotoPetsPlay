'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, LogOut, Menu, X, Users, MapPin, ListTodo, BarChart3, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAdminAuthStore } from '@/lib/store/admin-auth-store';
import { createClient } from '@/src/infrastructure/config/supabase';
import { showToast } from '@/lib/utils/toast';

const NAV_ITEMS = [
  { href: '/admin/users', label: 'Usuarios', icon: Users },
  { href: '/admin/locations', label: 'Locaciones', icon: MapPin },
  { href: '/admin/rounds', label: 'Rondas', icon: ListTodo },
  { href: '/admin/reports', label: 'Reportes', icon: BarChart3 },
  { href: '/admin/staff', label: 'Staff', icon: UserCheck },
];

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const logout = useAdminAuthStore((state) => state.logout);

  const handleLogout = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      logout();
      showToast.info('Sesión cerrada', 'Has cerrado sesión exitosamente');
      router.push('/admin/login');
    } catch {
      showToast.error('Error', 'No se pudo cerrar la sesión');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 border-r border-slate-800 transform transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo/Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-gradient-to-br from-violet-600 to-blue-600 rounded-lg flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-white">Panel Admin</h1>
                <p className="text-xs text-slate-400">LotoPetsPlay</p>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 px-3 py-2.5 text-sm text-slate-300 rounded-lg hover:bg-slate-800 hover:text-white transition-colors"
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                {item.label}
              </a>
            ))}
          </nav>

          {/* Footer / Logout */}
          <div className="px-4 py-4 border-t border-slate-800">
            <Button
              onClick={handleLogout}
              variant="outline"
              className="w-full border-slate-700 text-slate-300 hover:bg-red-600/10 hover:text-red-400 hover:border-red-600/30 cursor-pointer"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Cerrar Sesión
            </Button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:ml-64">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-slate-900/80 backdrop-blur-xl border-b border-slate-800 px-4 lg:px-6 py-3 flex items-center justify-between">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden text-slate-400 hover:text-white"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3 ml-auto">
            <div className="text-right">
              <p className="text-sm font-medium text-white">Administrador</p>
              <p className="text-xs text-slate-400">Panel de Gestión</p>
            </div>
            <div className="w-9 h-9 bg-gradient-to-br from-violet-600 to-blue-600 rounded-full flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
