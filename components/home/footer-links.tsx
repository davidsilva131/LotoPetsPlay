import Link from "next/link"
import Image from "next/image"
import { SocialLinks } from "./social-links"

const infoLinks = [
  { name: "Política de Privacidad", href: "/politica-privacidad" },
  { name: "Condiciones de uso", href: "/condiciones-uso" },
  { name: "Política de Cookies", href: "/politica-cookies" },
  { name: "Términos de los servicios", href: "/terminos-servicios" },
]

const helpLinks = [
  { name: "Preguntas frecuentes", href: "/preguntas-frecuentes" },
  { name: "Contáctanos", href: "/contacto" },
]

export function FooterLinks() {
  return (
    <footer className="bg-[#0A1628] border-t-4 border-[#F2D231] relative overflow-hidden">
      {/* Batman dog decoration — hidden on mobile to avoid overlapping content */}
      <div className="hidden md:block absolute right-0 bottom-0 w-56 h-56 lg:w-80 lg:h-80 xl:w-96 xl:h-full opacity-90 pointer-events-none">
        <Image 
          src="/assets/batman.svg" 
          alt="Batman Logo" 
          fill
          className="object-contain object-bottom"
          aria-hidden="true"
        />
      </div>

      <div className="container mx-auto px-4 sm:px-6 py-8 md:py-12 relative z-10">
        {/* Main grid — 1 col on mobile, 2 on sm, 4 on lg */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          {/* Logo and Description */}
          <div className="space-y-4 sm:col-span-2 lg:col-span-1">
            <div className="w-40">
              <Image 
                src="/assets/LotoPetsPlay.svg" 
                alt="LotoPetsPlay" 
                width={160}
                height={60}
                className="w-full h-auto"
              />
            </div>
            <p className="text-white text-sm leading-relaxed">
              Puedes conseguir tus lotes favoritos a los mejores precios. Todas las marcas de loterías disponibles en el territorio nacional están aquí en listas de fácil!
            </p>
            <p className="text-white text-xs leading-relaxed">
              Macarena Limited RH420089 (13 Lypiattis Court Office 205, 2nd floor Nicosia 2325, 30A Florinis, Ciprus
            </p>
          </div>

          {/* Information Section */}
          <div className="flex flex-col lg:mt-16">
            <h3 className="text-[#F2D231] font-bold text-lg mb-4 uppercase">
              Información
            </h3>
            <nav className="flex flex-col gap-3">
              {infoLinks.map((link) => (
                <Link 
                  key={link.href}
                  href={link.href} 
                  className="text-white text-sm hover:text-[#F2D231] transition-colors leading-normal"
                >
                  {link.name}
                </Link>
              ))}
            </nav>
          </div>

          {/* Help Section */}
          <div className="flex flex-col lg:mt-16">
            <h3 className="text-[#F2D231] font-bold text-lg mb-4 uppercase">
              Ayuda
            </h3>
            <nav className="flex flex-col gap-3">
              {helpLinks.map((link) => (
                <Link 
                  key={link.href}
                  href={link.href} 
                  className="text-white text-sm hover:text-[#F2D231] transition-colors leading-normal"
                >
                  {link.name}
                </Link>
              ))}
            </nav>
          </div>

          {/* Sponsored By Section */}
          <div className="flex flex-col lg:mt-16">
            <h3 className="text-[#F2D231] font-bold text-lg mb-4 uppercase">
              Auspiciado por:
            </h3>
            <div className="flex justify-start">
              <Image 
                src="/assets/loteria-tachira.svg" 
                alt="Lotería del Táchira" 
                width={120}
                height={120}
                className="w-20 h-20"
              />
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/10 pt-6 mb-6">
          <div className="flex flex-wrap items-center gap-6 md:gap-8 justify-between md:justify-start">
            <SocialLinks />
            
            <div className="flex items-center gap-2">
              <Image 
                src="/assets/+18.svg" 
                alt="Mayores de 18 años" 
                width={36}
                height={36}
              />
              <p className="text-white text-[10px] leading-tight max-w-[140px]">
                Si usted es menor de edad, conforme a la ley su participación está prohibida
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <Image 
                src="/assets/online-red.svg" 
                alt="" 
                width={18}
                height={18}
                aria-hidden="true"
              />
              <p className="text-white text-xs">
                Soporte@lotopetsplay.com
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <div>
                <p className="text-[#F2D231] font-bold text-[10px] uppercase leading-tight">Desarrollado</p>
                <p className="text-[#F2D231] font-bold text-[10px] uppercase leading-tight">por:</p>
              </div>
              <Image 
                src="/assets/fibu-white.svg" 
                alt="Fishing Bugs" 
                width={100}
                height={25}
              />
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="pt-2 text-center">
          <p className="text-white text-xs">
            Todos los derechos reservados, código de permiso #33432143
          </p>
        </div>
      </div>
    </footer>
  )
}
