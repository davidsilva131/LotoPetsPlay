'use client';

import { CircleCheckIcon, InfoIcon, OctagonXIcon, TriangleAlertIcon } from 'lucide-react';
import { Toaster as Sonner } from 'sonner';

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      position="top-right"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
      }}
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--toast-border-radius': 'var(--radius)',
          '--toast-width': '320px',
          '--success-bg': '#f0fdf4',
          '--success-text': '#15803d',
          '--success-border': '#bbf7d0',
          '--error-bg': '#fef2f2',
          '--error-text': '#b91c1c',
          '--error-border': '#fecaca',
          '--warning-bg': '#fefce8',
          '--warning-text': '#a16207',
          '--warning-border': '#fde047',
          '--info-bg': '#eff6ff',
          '--info-text': '#1d4ed8',
          '--info-border': '#bfdbfe',
        } as React.CSSProperties
      }
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'group toast flex flex-row items-center gap-3 group-[.toaster]:bg-white group-[.toaster]:border group-[.toaster]:shadow-lg group-[.toaster]:rounded-lg group-[.toaster]:px-4 group-[.toaster]:py-3',
          icon: 'group-[.toast]:shrink-0',
          title: 'group-[.toast]:font-medium group-[.toast]:text-sm group-[.toast]:leading-tight',
          description:
            'group-[.toast]:text-xs group-[.toast]:text-muted-foreground group-[.toast]:leading-tight',
          actionButton:
            'group-[.toast]:bg-primary group-[.toast]:text-primary-foreground group-[.toast]:text-xs group-[.toast]:rounded-md group-[.toast]:px-3 group-[.toast]:py-1.5',
          cancelButton:
            'group-[.toast]:bg-muted group-[.toast]:text-muted-foreground group-[.toast]:text-xs group-[.toast]:rounded-md group-[.toast]:px-3 group-[.toast]:py-1.5',
          success:
            'group-[.toaster]:border-green-200 group-[.toaster]:bg-[var(--success-bg)] group-[.toaster]:text-[var(--success-text)]',
          error:
            'group-[.toaster]:border-red-200 group-[.toaster]:bg-[var(--error-bg)] group-[.toaster]:text-[var(--error-text)]',
          warning:
            'group-[.toaster]:border-yellow-200 group-[.toaster]:bg-[var(--warning-bg)] group-[.toaster]:text-[var(--warning-text)]',
          info: 'group-[.toaster]:border-blue-200 group-[.toaster]:bg-[var(--info-bg)] group-[.toaster]:text-[var(--info-text)]',
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
