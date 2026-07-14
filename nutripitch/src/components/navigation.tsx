'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useState } from 'react'

export function Navigation() {
  const pathname = usePathname()
  const [loading, setLoading] = useState(false)

  const isActive = (path: string) => pathname === path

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

  // Ne pas afficher la nav sur la page d'accueil ou onboarding
  if (pathname === '/' || pathname === '/onboarding') {
    return null
  }

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: '📊' },
    { label: 'Hebdo', path: '/weekly', icon: '📈' },
    { label: 'Favoris', path: '/favorites', icon: '🍽️' },
    { label: 'Science', path: '/science', icon: '🔬' },
  ]

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex justify-between items-center h-20">
          {/* Nav Items */}
          <div className="flex gap-1 flex-1">
            {navItems.map((item) => (
              <Link
                key={item.path}
                href={item.path}
                className={`flex-1 flex flex-col items-center justify-center gap-1 py-2 px-3 rounded-lg transition-colors ${
                  isActive(item.path)
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span className="text-xl">{item.icon}</span>
                <span className="text-xs font-medium">{item.label}</span>
              </Link>
            ))}
          </div>

          {/* Logout Button */}
          <button
            onClick={handleLogout}
            disabled={loading}
            className="ml-2 p-3 text-slate-600 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors disabled:opacity-50"
            title="Déconnexion"
          >
            <span className="text-lg">🚪</span>
          </button>
        </div>
      </div>
    </nav>
  )
}
