import Image from "next/image"
import Link from "next/link"

const socialNetworks = [
  { name: "Facebook", icon: "/assets/face-red.svg", url: "#" },
  { name: "TikTok", icon: "/assets/tiktok-red.svg", url: "#" },
  { name: "Instagram", icon: "/assets/instagram-red.svg", url: "#" },
  { name: "YouTube", icon: "/assets/youtube-red.svg", url: "#" },
  { name: "Twitch", icon: "/assets/twitch-red.svg", url: "#" },
  { name: "WhatsApp", icon: "/assets/whatsapp-red.svg", url: "#" },
]

export function SocialLinks() {
  return (
    <nav className="flex gap-2 items-center justify-start border-2 border-transparent px-8 py-3 min-w-60" aria-label="Redes sociales">
      {socialNetworks.map((social) => (
        <Link 
          key={social.name}
          href={social.url} 
          className="hover:scale-110 transition-transform"
          aria-label={`Visitar nuestro ${social.name}`}
        >
          <Image src={social.icon} alt="" width={28} height={28} aria-hidden="true" />
        </Link>
      ))}
    </nav>
  )
}
