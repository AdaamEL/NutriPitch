/**
 * Types Supabase pour NutriPitch — alignés avec le schéma PostgreSQL.
 *
 * Le profil vit dans `user_profiles` (scopé par `id = auth.uid()`), plus dans
 * `auth.users.user_metadata`. Les objectifs effectifs sont *calculés* à la
 * lecture (voir `@/lib/nutrition/calc`) ; on ne stocke que les entrées du
 * profil + les surcharges du mode manuel.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'intense'
export type Gender = 'male' | 'female'
export type GoalMode = 'auto' | 'manual'
export type EntryType = 'favorite' | 'manual' | 'ai'

export interface Database {
  public: {
    Tables: {
      user_profiles: {
        Row: {
          id: string // UUID = auth.users.id
          created_at: string
          updated_at: string
          gender: Gender
          age: number
          weight_kg: number
          height_cm: number
          activity_level: ActivityLevel
          goal_mode: GoalMode
          daily_deficit: number
          // Surcharges du mode manuel (null = recalcul auto)
          manual_daily_calories: number | null
          manual_protein_g: number | null
          manual_carbs_g: number | null
          manual_fats_g: number | null
        }
        Insert: {
          id: string
          created_at?: string
          updated_at?: string
          gender: Gender
          age: number
          weight_kg: number
          height_cm: number
          activity_level: ActivityLevel
          goal_mode?: GoalMode
          daily_deficit?: number
          manual_daily_calories?: number | null
          manual_protein_g?: number | null
          manual_carbs_g?: number | null
          manual_fats_g?: number | null
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          gender?: Gender
          age?: number
          weight_kg?: number
          height_cm?: number
          activity_level?: ActivityLevel
          goal_mode?: GoalMode
          daily_deficit?: number
          manual_daily_calories?: number | null
          manual_protein_g?: number | null
          manual_carbs_g?: number | null
          manual_fats_g?: number | null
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
          user_id: string
          log_date: string // YYYY-MM-DD
          created_at: string
          food_name: string
          calories: number
          protein_g: number
          carbs_g: number
          fats_g: number
          entry_type: EntryType
          food_favorite_id: string | null // FK nullable — snapshot des macros dans le log
        }
        Insert: {
          id?: string
          user_id: string
          log_date: string
          created_at?: string
          food_name: string
          calories: number
          protein_g?: number
          carbs_g?: number
          fats_g?: number
          entry_type?: EntryType
          food_favorite_id?: string | null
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
          entry_type?: EntryType
          food_favorite_id?: string | null
        }
      }
      daily_targets: {
        Row: {
          user_id: string
          target_date: string // YYYY-MM-DD
          target_calories: number
          created_at: string
          updated_at: string
        }
        Insert: {
          user_id: string
          target_date: string
          target_calories: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          user_id?: string
          target_date?: string
          target_calories?: number
          created_at?: string
          updated_at?: string
        }
      }
      daily_water: {
        Row: {
          user_id: string
          water_date: string // YYYY-MM-DD
          water_ml: number
          created_at: string
          updated_at: string
        }
        Insert: {
          user_id: string
          water_date: string
          water_ml: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          user_id?: string
          water_date?: string
          water_ml?: number
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

// Alias pratiques
export type UserProfile = Database['public']['Tables']['user_profiles']['Row']
export type FoodFavorite = Database['public']['Tables']['food_favorites']['Row']
export type DailyLog = Database['public']['Tables']['daily_logs']['Row']
export type DailyTarget = Database['public']['Tables']['daily_targets']['Row']
export type DailyWater = Database['public']['Tables']['daily_water']['Row']
