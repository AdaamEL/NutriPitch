'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useState } from 'react'
import {
  LayoutDashboard,
  TrendingUp,
  Utensils,
  MessageCircle,
  FlaskConical,
  LogOut,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'

type NavItem = {
  label: string
  path: string
  icon: LucideIcon
}

const navItems: NavItem[] = [
  { label: 'Accueil', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Hebdo', path: '/weekly', icon: TrendingUp },
  { label: 'Favoris', path: '/favorites', icon: Utensils },
  { label: 'Coach', path: '/chat', icon: MessageCircle },
  { label: 'Science', path: '/science', icon: FlaskConical },
]

export function Navigation() {
  const pathname = usePathname()
  const [loading, setLoading] = useState(false)

  const handleLogout = async () => {
    try {
      setLoading(true)
      await supabase.auth.signOut()
      window.location.href = '/'
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      setLoading(false)
    }
  }

  // Pas de nav sur l'accueil ou l'onboarding
  if (pathname === '/' || pathname === '/onboarding') {
    return null
  }

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 pb-safe backdrop-blur-lg">
      <div className="mx-auto flex max-w-2xl items-stretch gap-0.5 px-2 py-1.5">
        {navItems.map((item) => {
          const active = pathname === item.path
          const Icon = item.icon
          return (
            <Link
              key={item.path}
              href={item.path}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group relative flex min-h-13 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 transition-colors active:scale-[0.94]',
                active
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <span
                className={cn(
                  'grid size-9 place-items-center rounded-xl transition-colors',
                  active ? 'bg-primary/15' : 'bg-transparent'
                )}
              >
                <Icon
                  className="size-5.5"
                  strokeWidth={active ? 2.5 : 2}
                  aria-hidden
                />
              </span>
              <span className="text-[10px] font-semibold leading-none tracking-tight">
                {item.label}
              </span>
            </Link>
          )
        })}

        <button
          onClick={handleLogout}
          disabled={loading}
          aria-label="Déconnexion"
          className="flex min-h-13 w-12 flex-col items-center justify-center gap-1 rounded-2xl text-muted-foreground transition-colors hover:text-destructive active:scale-[0.94] disabled:opacity-50"
        >
          <span className="grid size-9 place-items-center rounded-xl">
            <LogOut className="size-5.5" strokeWidth={2} aria-hidden />
          </span>
          <span className="text-[10px] font-semibold leading-none tracking-tight">
            Sortir
          </span>
        </button>
      </div>
    </nav>
  )
}
