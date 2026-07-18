import { renderAppIcon } from '@/lib/pwa-icon'

// Icône « Ajouter à l'écran d'accueil » iOS (180×180).
export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

export default function AppleIcon() {
  return renderAppIcon(180)
}
