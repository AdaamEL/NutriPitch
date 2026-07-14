/**
 * Types Supabase générés pour NutriPitch
 * Alignés avec le schéma PostgreSQL
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      user_profiles: {
        Row: {
          id: string // UUID
          created_at: string
          updated_at: string
          age: number
          weight_kg: number
          height_cm: number
          activity_level: 'sedentary' | 'light' | 'moderate' | 'intense'
          target_daily_calories: number
          target_weekly_calories: number
          target_protein_g: number
          target_carbs_g: number
          target_fats_g: number
          bmr: number
          tdee: number
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          age: number
          weight_kg: number
          height_cm: number
          activity_level: 'sedentary' | 'light' | 'moderate' | 'intense'
          target_daily_calories: number
          target_weekly_calories: number
          target_protein_g: number
          target_carbs_g: number
          target_fats_g: number
          bmr: number
          tdee: number
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          age?: number
          weight_kg?: number
          height_cm?: number
          activity_level?: 'sedentary' | 'light' | 'moderate' | 'intense'
          target_daily_calories?: number
          target_weekly_calories?: number
          target_protein_g?: number
          target_carbs_g?: number
          target_fats_g?: number
          bmr?: number
          tdee?: number
        }
      }
      food_favorites: {
        Row: {
          id: string
          user_id: string // FK to auth.users.id
          created_at: string
          name: string
          calories: number
          protein_g: number
          carbs_g: number
          fats_g: number
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string
          name: string
          calories: number
          protein_g: number
          carbs_g: number
          fats_g: number
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string
          name?: string
          calories?: number
          protein_g?: number
          carbs_g?: number
          fats_g?: number
        }
      }
      daily_logs: {
        Row: {
          id: string
          user_id: string // FK to user_profiles.id
          log_date: string // YYYY-MM-DD
          created_at: string
          food_name: string
          calories: number
          protein_g: number
          carbs_g: number
          fats_g: number
        }
        Insert: {
          id?: string
          user_id: string
          log_date: string
          created_at?: string
          food_name: string
          calories: number
          protein_g: number
          carbs_g: number
          fats_g: number
        }
        Update: {
          id?: string
          user_id?: string
          log_date?: string
          created_at?: string
          food_name?: string
          calories?: number
          protein_g?: number
          carbs_g?: number
          fats_g?: number
        }
      }
    }
    Views: {}
    Functions: {}
    Enums: {}
    CompositeTypes: {}
  }
}

// Alias pour utilisation pratique
export type UserProfile = Database['public']['Tables']['user_profiles']['Row']
export type FoodFavorite = Database['public']['Tables']['food_favorites']['Row']
export type DailyLog = Database['public']['Tables']['daily_logs']['Row']
