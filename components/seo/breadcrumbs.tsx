import React from 'react'

interface BreadcrumbItem {
  label: string
  href: string
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[]
  className?: string
}

/**
 * Componente de breadcrumbs (migas de pan) optimizado para SEO
 * Ayuda a la navegación y mejora el posicionamiento en buscadores
 */
export function Breadcrumbs({ items, className = '' }: BreadcrumbsProps) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol
        itemScope
        itemType="https://schema.org/BreadcrumbList"
        className="flex flex-wrap items-center gap-2 text-sm"
      >
        {items.map((item, index) => (
          <li
            key={item.href}
            itemProp="itemListElement"
            itemScope
            itemType="https://schema.org/ListItem"
            className="flex items-center gap-2"
          >
            {index < items.length - 1 ? (
              <>
                <a
                  href={item.href}
                  itemProp="item"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  <span itemProp="name">{item.label}</span>
                </a>
                <meta itemProp="position" content={String(index + 1)} />
                <span className="text-muted-foreground">/</span>
              </>
            ) : (
              <>
                <span
                  itemProp="name"
                  className="text-foreground font-medium"
                  aria-current="page"
                >
                  {item.label}
                </span>
                <meta itemProp="position" content={String(index + 1)} />
              </>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
