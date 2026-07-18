import { ImageResponse } from 'next/og'

/**
 * Icône NutriPitch générée à la volée (aucun asset binaire nécessaire).
 * Carré arrondi émeraude sur fond charbon, glyphe « N ».
 */
export function renderAppIcon(size: number) {
  const radius = Math.round(size * 0.22)
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0d1210',
        }}
      >
        <div
          style={{
            width: '78%',
            height: '78%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radius,
            background: '#10b981',
            color: '#0d1210',
            fontSize: size * 0.5,
            fontWeight: 800,
            fontFamily: 'sans-serif',
          }}
        >
          N
        </div>
      </div>
    ),
    { width: size, height: size }
  )
}
