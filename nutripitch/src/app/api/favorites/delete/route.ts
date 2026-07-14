import { createServerClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'Missing id parameter' },
        { status: 400 }
      )
    }

    const supabase = createServerClient({ useServiceRole: true })

    const { error } = await supabase
      .from('food_favorites')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Failed to delete favorite:', error)
      return NextResponse.json(
        { error: error.message || 'Failed to delete favorite' },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { success: true, message: 'Favorite deleted' },
      { status: 200 }
    )
  } catch (error) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
