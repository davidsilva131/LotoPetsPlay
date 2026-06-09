'use client';

import Image from 'next/image';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

interface OptimizedAvatarProps {
  src?: string;
  alt: string;
  fallback: string;
  size: 40 | 48 | 112;
  className?: string;
  fallbackClassName?: string;
}

export function OptimizedAvatar({
  src,
  alt,
  fallback,
  size,
  className,
  fallbackClassName,
}: OptimizedAvatarProps) {
  const sizeClasses = {
    40: 'h-10 w-10',
    48: 'h-12 w-12',
    112: 'w-24 h-24 md:w-28 md:h-28',
  };

  return (
    <Avatar className={className ?? sizeClasses[size]}>
      {src ? (
        <div className="relative size-full overflow-hidden rounded-full">
          <Image
            src={src}
            alt={alt}
            width={size}
            height={size}
            sizes={`${size}px`}
            className="aspect-square size-full object-cover"
            loading="lazy"
            unoptimized={false}
          />
        </div>
      ) : null}
      <AvatarFallback className={fallbackClassName}>{fallback}</AvatarFallback>
    </Avatar>
  );
}
