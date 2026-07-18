import { createServerClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'

/**
 * POST /api/webhooks/quick-add
 * 
 * Webhook sécurisé pour ajouter rapidement un log calorique via Raccourci Siri/Apple Watch
 * 
 * Params:
 * - token: Secret token (env var: WEBHOOK_SECRET)
 * - user_id: UUID de l'utilisateur
 * - food_name: Nom de l'aliment
 * - calories: Calories
 * - protein_g: Protéines (optionnel)
 * - carbs_g: Glucides (optionnel)
 * - fats_g: Lipides (optionnel)
 */
export async function POST(request: NextRequest) {
  try {
    // Vérifier le token secret
    const token = request.headers.get('x-webhook-token')
    const expectedToken = process.env.WEBHOOK_SECRET

    if (!expectedToken || token !== expectedToken) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Parser le body
    const body = await request.json()
    const { user_id, food_name, calories, protein_g = 0, carbs_g = 0, fats_g = 0 } = body

    // Validation
    if (!user_id || !food_name || typeof calories !== 'number') {
      return NextResponse.json(
        { error: 'Missing required fields: user_id, food_name, calories' },
        { status: 400 }
      )
    }

    // Créer un client Supabase avec service role pour contourner les RLS
    const supabase = createServerClient({ useServiceRole: true })

    // Vérifier que l'utilisateur existe
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('id')
      .eq('id', user_id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Ajouter le log pour aujourd'hui
    const today = new Date().toISOString().split('T')[0]

    const { data: logData, error: logError } = await supabase
      .from('daily_logs')
      .insert([{
        user_id,
        log_date: today,
        food_name,
        calories,
        protein_g: Math.max(0, protein_g),
        carbs_g: Math.max(0, carbs_g),
        fats_g: Math.max(0, fats_g),
        entry_type: 'ai',
      }] as any)
      .select()

    if (logError) {
      return NextResponse.json(
        { error: `Failed to create log: ${logError.message}` },
        { status: 500 }
      )
    }

    return NextResponse.json(
      {
        success: true,
        message: `${food_name} ajouté (${calories} kcal)`,
        data: logData,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Webhook error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
