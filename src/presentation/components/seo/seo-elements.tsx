import Image from 'next/image'

interface SEOImageProps {
  src: string
  alt: string
  width: number
  height: number
  priority?: boolean
  title?: string
  className?: string
}

/**
 * Componente de imagen optimizado para SEO
 * Incluye lazy loading, alt text obligatorio y optimizaciones de Next.js
 */
export function SEOImage({
  src,
  alt,
  width,
  height,
  priority = false,
  title,
  className,
}: SEOImageProps) {
  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      priority={priority}
      title={title}
      className={className}
      loading={priority ? 'eager' : 'lazy'}
      placeholder="blur"
      blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg=="
      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
    />
  )
}

interface SEOLinkProps {
  href: string
  children: React.ReactNode
  title?: string
  rel?: string
  className?: string
  external?: boolean
}

/**
 * Componente de enlace optimizado para SEO
 * Maneja automáticamente enlaces externos con rel="noopener noreferrer"
 */
export function SEOLink({
  href,
  children,
  title,
  rel,
  className,
  external = false,
}: SEOLinkProps) {
  const isExternal = external || href.startsWith('http')
  
  return (
    <a
      href={href}
      title={title}
      rel={isExternal ? rel || 'noopener noreferrer' : rel}
      target={isExternal ? '_blank' : undefined}
      className={className}
    >
      {children}
    </a>
  )
}

interface SEOHeadingProps {
  level: 1 | 2 | 3 | 4 | 5 | 6
  children: React.ReactNode
  id?: string
  className?: string
}

/**
 * Componente de encabezado semántico
 * Asegura la jerarquía correcta de headings para SEO
 */
export function SEOHeading({ level, children, id, className }: SEOHeadingProps) {
  const headings = {
    1: 'h1',
    2: 'h2',
    3: 'h3',
    4: 'h4',
    5: 'h5',
    6: 'h6',
  } as const
  
  const Tag = headings[level] as any
  
  return (
    <Tag id={id} className={className}>
      {children}
    </Tag>
  )
}

interface SEOVideoProps {
  src: string
  poster?: string
  title: string
  width?: number
  height?: number
  className?: string
}

/**
 * Componente de video optimizado para SEO
 * Incluye poster, título descriptivo y atributos semánticos
 */
export function SEOVideo({
  src,
  poster,
  title,
  width,
  height,
  className,
}: SEOVideoProps) {
  return (
    <video
      src={src}
      poster={poster}
      title={title}
      width={width}
      height={height}
      className={className}
      controls
      preload="metadata"
      itemScope
      itemType="https://schema.org/VideoObject"
    >
      <meta itemProp="name" content={title} />
      <meta itemProp="uploadDate" content={new Date().toISOString()} />
      {poster && <meta itemProp="thumbnailUrl" content={poster} />}
      Tu navegador no soporta el elemento de video.
    </video>
  )
}
