import Image from "next/image"

const sponsors = [
  {
    label: "Auspiciado por:",
    logo: "/assets/loteria-tachira.svg",
    alt: "Lotería del Táchira",
    width: 60,
    height: 60,
    className: "bg-white rounded-full p-2",
    containerWidth: "100px"
  },
  {
    label: "Desarrollado por:",
    logo: "/assets/fibu-white.svg",
    alt: "FishingBugs",
    width: 120,
    height: 40,
    className: "",
    containerWidth: "120px"
  },
]

export function Sponsors() {
  return (
    <aside className="flex items-start gap-4" aria-label="Auspiciadores y desarrolladores">
      <div className="flex flex-col items-start">
        <div className="flex gap-2 mb-2">
          {sponsors.map((sponsor) => (
            <span 
              key={sponsor.label}
              className="bg-[#1730C0] text-white text-xs px-2 py-1 rounded"
            >
              {sponsor.label}
            </span>
          ))}
        </div>
        <div className="flex gap-4 items-center">
          {sponsors.map((sponsor) => (
            <div 
              key={sponsor.alt}
              className="flex items-center justify-center" 
              style={{width: sponsor.containerWidth}}
            >
              <Image 
                src={sponsor.logo} 
                alt={sponsor.alt} 
                width={sponsor.width} 
                height={sponsor.height} 
                className={sponsor.className} 
              />
            </div>
          ))}
        </div>
      </div>
    </aside>
  )
}
