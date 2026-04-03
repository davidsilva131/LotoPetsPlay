import Link from "next/link"

const policyLinks = [
  { name: "Política de Privacidad", href: "/politica-privacidad" },
  { name: "Condiciones de uso", href: "/condiciones-uso" },
  { name: "Política de Cookies", href: "/politica-cookies" },
]

export function FooterLinks() {
  return (
    <nav className="flex flex-wrap justify-center lg:justify-start gap-x-4 gap-y-2 text-white text-sm" aria-label="Enlaces de políticas">
      {policyLinks.map((link, index) => (
        <span key={link.href}>
          <Link 
            href={link.href} 
            className="hover:text-[#F2D231] transition-colors"
          >
            {link.name}
          </Link>
          {index < policyLinks.length - 1 && <span aria-hidden="true"> | </span>}
        </span>
      ))}
    </nav>
  )
}
