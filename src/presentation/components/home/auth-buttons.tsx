import { Button } from "@/presentation/components/ui/button"

export function AuthButtons() {
  return (
    <nav className="flex gap-4 mb-6">
      <Button 
        variant="outline" 
        className="bg-transparent border-2 border-white text-white hover:bg-white hover:text-black px-8 py-3 text-sm font-bold rounded-lg transition-all uppercase tracking-wide min-w-60"
      >
        INICIO DE SESIÓN
      </Button>
      <Button 
        className="bg-[#0052FF] hover:bg-white hover:text-[#0052FF] text-white border-2 border-white px-8 py-3 text-sm font-bold rounded-lg transition-all uppercase tracking-wide hover:scale-105 min-w-60"
      >
        REGÍSTRATE
      </Button>
    </nav>
  )
}
