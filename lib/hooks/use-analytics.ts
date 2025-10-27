'use client'

import { useEffect } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'

/**
 * Hook para rastrear vistas de página en Google Analytics
 * Se ejecuta automáticamente cuando cambia la ruta
 */
export function usePageTracking() {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  useEffect(() => {
    if (typeof window !== 'undefined' && (window as any).gtag) {
      const url = pathname + (searchParams?.toString() ? `?${searchParams.toString()}` : '')
      
      ;(window as any).gtag('config', process.env.NEXT_PUBLIC_GA_ID, {
        page_path: url,
      })
    }
  }, [pathname, searchParams])
}

/**
 * Hook para rastrear eventos personalizados
 */
export function useEventTracking() {
  const trackEvent = (
    action: string,
    category: string,
    label?: string,
    value?: number
  ) => {
    if (typeof window !== 'undefined' && (window as any).gtag) {
      ;(window as any).gtag('event', action, {
        event_category: category,
        event_label: label,
        value: value,
      })
    }
  }

  return { trackEvent }
}

/**
 * Hook para rastrear clics en botones/enlaces
 */
export function useClickTracking(elementName: string, category = 'engagement') {
  const { trackEvent } = useEventTracking()

  const trackClick = () => {
    trackEvent('click', category, elementName)
  }

  return { trackClick }
}

/**
 * Hook para rastrear conversiones
 */
export function useConversionTracking() {
  const trackConversion = (
    conversionType: string,
    value?: number,
    currency = 'USD'
  ) => {
    if (typeof window !== 'undefined') {
      // Google Analytics
      if ((window as any).gtag) {
        ;(window as any).gtag('event', 'conversion', {
          send_to: process.env.NEXT_PUBLIC_GA_ID,
          value: value,
          currency: currency,
          transaction_id: `${Date.now()}-${Math.random()}`,
        })
      }

      // Facebook Pixel
      if ((window as any).fbq) {
        ;(window as any).fbq('track', conversionType, {
          value: value,
          currency: currency,
        })
      }
    }
  }

  return { trackConversion }
}

/**
 * Hook para rastrear tiempo en página
 */
export function useTimeOnPage() {
  const pathname = usePathname()

  useEffect(() => {
    const startTime = Date.now()

    return () => {
      const timeSpent = Math.round((Date.now() - startTime) / 1000)
      
      if (typeof window !== 'undefined' && (window as any).gtag) {
        ;(window as any).gtag('event', 'timing_complete', {
          name: 'time_on_page',
          value: timeSpent,
          event_category: 'engagement',
          event_label: pathname,
        })
      }
    }
  }, [pathname])
}

/**
 * Hook para rastrear scroll depth
 */
export function useScrollDepth() {
  useEffect(() => {
    let maxScroll = 0
    const milestones = [25, 50, 75, 100]
    const triggered = new Set<number>()

    const handleScroll = () => {
      const scrollPercent = Math.round(
        (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100
      )

      if (scrollPercent > maxScroll) {
        maxScroll = scrollPercent

        milestones.forEach((milestone) => {
          if (scrollPercent >= milestone && !triggered.has(milestone)) {
            triggered.add(milestone)
            
            if (typeof window !== 'undefined' && (window as any).gtag) {
              ;(window as any).gtag('event', 'scroll', {
                event_category: 'engagement',
                event_label: `${milestone}%`,
                value: milestone,
              })
            }
          }
        })
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])
}
