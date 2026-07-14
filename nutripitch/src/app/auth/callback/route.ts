import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  // Simple redirect to root to avoid 404s for legacy verification links
  const url = new URL(request.url)
  return NextResponse.redirect(new URL('/', url.origin))
}
