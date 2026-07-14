import { createServerClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { user_id, name, calories, protein_g, carbs_g, fats_g } = body

    // Validation
    if (!user_id || !name || typeof calories !== 'number' || typeof protein_g !== 'number' || typeof carbs_g !== 'number' || typeof fats_g !== 'number') {
      return NextResponse.json(
        { error: 'Missing or invalid required fields' },
        { status: 400 }
      )
    }

    const supabase = createServerClient({ useServiceRole: true })

    const { error } = await supabase
      .from('food_favorites')
      .insert([{
        user_id,
        name,
        calories,
        protein_g,
        carbs_g,
        fats_g,
      }] as any)

    if (error) {
      console.error('❌ Failed to add favorite:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      })
      return NextResponse.json(
        { 
          error: error.message || 'Failed to add favorite',
          code: error.code,
        },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { success: true, message: `${name} added to favorites` },
      { status: 201 }
    )
  } catch (error) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
