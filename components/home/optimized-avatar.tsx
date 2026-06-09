'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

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

  const [imageLoaded, setImageLoaded] = useState(!src);
  const [imageError, setImageError] = useState(false);
  const showFallback = !src || imageError || !imageLoaded;

  return (
    <Avatar className={cn(sizeClasses[size], className)}>
      {src && !imageError ? (
        <div className="relative size-full overflow-hidden rounded-full">
          <Image
            src={src}
            alt={alt}
            width={size}
            height={size}
            sizes={`${size}px`}
            className={cn(
              'aspect-square size-full object-cover transition-opacity',
              imageLoaded ? 'opacity-100' : 'opacity-0',
            )}
            loading="lazy"
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageError(true)}
          />
        </div>
      ) : null}
      {showFallback ? (
        <AvatarFallback className={fallbackClassName}>{fallback}</AvatarFallback>
      ) : null}
    </Avatar>
  );
}
