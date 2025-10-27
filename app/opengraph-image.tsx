import { ImageResponse } from 'next/og'
 
// Image metadata
export const alt = 'Loto Pets Play - Lotería de Animales Online'
export const size = {
  width: 1200,
  height: 630,
}
 
export const contentType = 'image/png'
 
// Image generation
export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          fontSize: 128,
          background: 'linear-gradient(135deg, #483E8C 0%, #1730C0 100%)',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontFamily: 'system-ui',
        }}
      >
        <div style={{ display: 'flex', fontSize: 72, fontWeight: 'bold' }}>
          🎰 Loto Pets Play
        </div>
        <div style={{ fontSize: 36, marginTop: 20, opacity: 0.9 }}>
          Lotería de Animales Online
        </div>
        <div style={{ fontSize: 28, marginTop: 10, opacity: 0.8 }}>
          Juega, Apuesta y Gana 💰
        </div>
      </div>
    ),
    {
      ...size,
    }
  )
}
