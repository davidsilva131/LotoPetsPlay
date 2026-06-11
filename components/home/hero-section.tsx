import Image from 'next/image';
import { AuthButtons } from './auth-buttons';
import { UserStats } from './user-stats';
import { SocialLinks } from './social-links';
import { FooterLinks } from './footer-links';
import { Sponsors } from './sponsors';

export function HeroSection() {
  return (
    <section className="flex flex-col items-center lg:items-start justify-center gap-6 w-full lg:w-1/2">
      {/* Logo */}
      <header className="mb-8">
        <Image
          src="/assets/LotoPetsPlay.svg"
          alt="Loto Pets Play"
          width={400}
          height={200}
          priority
          className="w-full max-w-md"
        />
      </header>

      {/* Botones de autenticación */}
      <AuthButtons />

      {/* Estadísticas y Redes Sociales */}
      <div className="flex flex-col xs:flex-row gap-4 xs:gap-4 mb-8 items-center xs:items-center w-full">
        <UserStats />
        <SocialLinks />
      </div>

      {/* Enlaces de Políticas */}

      {/* Logos de Auspicio */}
      <Sponsors />

      {/* Código */}
      <footer className="text-white text-xs">
        Todos los derechos reservados. Código de juego: <span className="font-bold">#91243152</span>
      </footer>

      <FooterLinks />
    </section>
  );
}
