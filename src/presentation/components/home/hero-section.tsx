import Image from 'next/image';
import { AuthButtons } from './auth-buttons';
import { UserStatsComponent } from './user-stats';
import { SocialLinksComponent } from './social-links';
import { FooterLinks } from './footer-links';
import { Sponsors } from './sponsors';

export function HeroSection() {
  return (
    <section className="flex flex-col items-center lg:items-start justify-center gap-6 w-full lg:w-1/2">
      {/* Logo */}
      <header>
        <Image
          src="/assets/LotoPetsPlay.svg"
          alt="Loto Pets Play"
          width={400}
          height={200}
          priority
          className="w-full max-w-xs sm:max-w-sm md:max-w-md"
        />
      </header>

      {/* Botones de autenticación */}
      <AuthButtons />

      {/* Estadísticas y Redes Sociales */}
      <div className="flex flex-wrap gap-4">
        <UserStatsComponent />
        <SocialLinksComponent />
      </div>

      {/* Enlaces de Políticas */}
      <FooterLinks />

      {/* Logos de Auspicio */}
      <Sponsors />

      {/* Código */}
      <footer className="text-white text-xs text-center lg:text-left">
        Todos los derechos reservados. Código de juego: <span className="font-bold">#91243152</span>
      </footer>
    </section>
  );
}
