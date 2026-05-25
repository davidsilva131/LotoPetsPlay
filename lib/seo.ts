/**
 * Utilidades SEO para Loto Pets Play
 * Este archivo contiene funciones helper para mejorar el SEO del sitio
 */

import { Metadata } from 'next';

interface PageSEOProps {
  title: string;
  description: string;
  keywords?: string[];
  image?: string;
  url?: string;
  type?: 'website' | 'article' | 'profile';
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
}

/**
 * Genera metadata optimizada para SEO de una página específica
 */
export function generatePageMetadata({
  title,
  description,
  keywords = [],
  image = '/opengraph-image',
  url = '',
  type = 'website',
  publishedTime,
  modifiedTime,
  author,
}: PageSEOProps): Metadata {
  const baseUrl = 'https://lotopetsplay.com';
  const fullUrl = `${baseUrl}${url}`;

  return {
    title,
    description,
    keywords: [...keywords, 'mascotas', 'pets', 'loto pets play'],
    authors: author ? [{ name: author }] : undefined,
    openGraph: {
      title,
      description,
      url: fullUrl,
      siteName: 'Loto Pets Play',
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
      locale: 'es_ES',
      type,
      publishedTime,
      modifiedTime,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/twitter-image'],
      creator: '@lotopetsplay',
    },
    alternates: {
      canonical: fullUrl,
    },
  };
}

/**
 * Genera JSON-LD para Schema.org
 */
export function generateOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Loto Pets Play',
    url: 'https://lotopetsplay.com',
    logo: 'https://lotopetsplay.com/logo.png',
    description:
      'Plataforma de lotería de animales online. Juega, apuesta y gana con la ruleta de animales más emocionante.',
    sameAs: [
      'https://facebook.com/lotopetsplay',
      'https://twitter.com/lotopetsplay',
      'https://instagram.com/lotopetsplay',
      'https://youtube.com/@lotopetsplay',
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Customer Service',
      availableLanguage: ['Spanish', 'English'],
      email: 'soporte@lotopetsplay.com',
    },
  };
}

/**
 * Genera JSON-LD para el juego/aplicación
 */
export function generateGameSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Game',
    name: 'Loto Pets Play - Lotería de Animales',
    description:
      'Juego de lotería online estilo ruleta donde apuestas por animales y ganas premios en efectivo',
    url: 'https://lotopetsplay.com',
    image: 'https://lotopetsplay.com/game-preview.jpg',
    genre: 'Casino, Lotería, Juegos de Azar',
    gamePlatform: 'Web Browser, Mobile',
    operatingSystem: 'Any',
    applicationCategory: 'GameApplication',
    offers: {
      '@type': 'Offer',
      availability: 'https://schema.org/InStock',
      price: '0',
      priceCurrency: 'USD',
    },
  };
}

/**
 * Genera JSON-LD para breadcrumbs
 */
export function generateBreadcrumbSchema(items: Array<{ name: string; url: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `https://lotopetsplay.com${item.url}`,
    })),
  };
}

/**
 * Genera JSON-LD para artículos
 */
export function generateArticleSchema({
  title,
  description,
  image,
  datePublished,
  dateModified,
  author,
}: {
  title: string;
  description: string;
  image: string;
  datePublished: string;
  dateModified?: string;
  author: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description,
    image,
    datePublished,
    dateModified: dateModified || datePublished,
    author: {
      '@type': 'Person',
      name: author,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Loto Pets Play',
      logo: {
        '@type': 'ImageObject',
        url: 'https://lotopetsplay.com/logo.png',
      },
    },
  };
}

/**
 * Genera JSON-LD para productos
 */
export function generateProductSchema({
  name,
  description,
  image,
  price,
  currency = 'USD',
  availability = 'InStock',
  rating,
  reviewCount,
}: {
  name: string;
  description: string;
  image: string;
  price: number;
  currency?: string;
  availability?: string;
  rating?: number;
  reviewCount?: number;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    description,
    image,
    offers: {
      '@type': 'Offer',
      price,
      priceCurrency: currency,
      availability: `https://schema.org/${availability}`,
    },
    aggregateRating: rating
      ? {
          '@type': 'AggregateRating',
          ratingValue: rating,
          reviewCount: reviewCount || 0,
        }
      : undefined,
  };
}

/**
 * Genera JSON-LD para FAQs específicas de lotería
 */
export function generateLotteryFAQSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: '¿Cómo funciona Loto Pets Play?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Loto Pets Play es una lotería online estilo ruleta donde cada número está asociado a un animal específico. Registrate, deposita fondos, selecciona tu animal favorito, realiza tu apuesta y gira la ruleta para ganar premios en efectivo.',
        },
      },
      {
        '@type': 'Question',
        name: '¿Cómo deposito dinero en mi cuenta?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Puedes depositar dinero de forma segura mediante tarjetas de crédito/débito, transferencias bancarias o billeteras electrónicas. Los depósitos son instantáneos y están protegidos con encriptación de nivel bancario.',
        },
      },
      {
        '@type': 'Question',
        name: '¿Cuál es la apuesta mínima y máxima?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'La apuesta mínima es de $1 USD y la máxima es de $1000 USD por jugada. Puedes ajustar tus límites de apuesta en la configuración de tu cuenta.',
        },
      },
      {
        '@type': 'Question',
        name: '¿Cuánto tiempo tardan los retiros?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Los retiros se procesan en un plazo de 24-48 horas. Los fondos llegarán a tu cuenta dependiendo del método de pago seleccionado.',
        },
      },
      {
        '@type': 'Question',
        name: '¿Es seguro jugar en Loto Pets Play?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Sí, Loto Pets Play utiliza tecnología de encriptación SSL, sistemas de pago seguros certificados y cumple con todas las regulaciones de juego responsable. Tus datos y transacciones están completamente protegidos.',
        },
      },
    ],
  };
}

/**
 * Genera JSON-LD para FAQs
 */
export function generateFAQSchema(faqs: Array<{ question: string; answer: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}
