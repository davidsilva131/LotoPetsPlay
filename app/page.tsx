import { Button } from "@/components/ui/button"
import { StructuredData } from "@/components/seo/structured-data"
import { generateOrganizationSchema } from "@/lib/seo"

export default function Home() {
  const organizationSchema = generateOrganizationSchema()
  
  const gameSchema = {
    '@context': 'https://schema.org',
    '@type': 'Game',
    name: 'Loto Pets Play',
    description: 'Lotería de animales online estilo ruleta. Apuesta por tu animal favorito y gana premios en efectivo.',
    genre: 'Casino, Lotería',
    gamePlatform: 'Web, Mobile',
  }

  return (
    <>
      <StructuredData data={organizationSchema} />
      <StructuredData data={gameSchema} />
      
      <main className="min-h-screen">
        <div>
          <Button>Jugar Ahora</Button>
        </div>
      </main>
    </>
  )
}