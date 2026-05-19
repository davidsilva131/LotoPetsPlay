import { ImageResponse } from 'next/og'

export const alt = 'Loto Pets Play'

export const size = {
  width: 1200,
  height: 630,
}

export const contentType = 'image/png'

export default async function TwitterImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #483E8C 0%, #1730C0 100%)',
          color: '#ffffff',
          fontFamily: 'system-ui',
        }}
      >
        <div style={{ fontSize: 72, fontWeight: 800, letterSpacing: -1 }}>Loto Pets Play</div>
        <div style={{ fontSize: 32, marginTop: 16, opacity: 0.92 }}>
          Loteria de Animales Online
        </div>
        <div style={{ fontSize: 24, marginTop: 10, opacity: 0.8 }}>
          Juega, apuesta y gana
        </div>
      </div>
    ),
    size
  )
}
