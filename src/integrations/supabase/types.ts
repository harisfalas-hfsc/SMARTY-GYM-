export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          created_at: string
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      backup_obsolete_wod_20261003: {
        Row: {
          activation: string | null
          category: string | null
          coach_rationale: string[] | null
          community_hidden: boolean | null
          community_source_id: string | null
          completed_at: string | null
          cool_down: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          description_html: string | null
          difficulty_label: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          finisher: string | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions: string | null
          instructions_html: string | null
          is_favorite: boolean | null
          is_shared: boolean | null
          is_wod: boolean | null
          location: string | null
          main_workout: string | null
          mood: string | null
          name: string | null
          needs_review: boolean | null
          plan: Json | null
          rating: number | null
          rationale: string | null
          review_warnings: string[] | null
          scheduled_at: string | null
          serial: number | null
          shared_at: string | null
          soft_tissue: string | null
          status: string | null
          tips: string[] | null
          tips_html: string | null
          updated_at: string | null
          user_id: string | null
          user_note: string | null
          warm_up: string | null
          wod_cycle_day: number | null
          wod_date: string | null
          wod_variant: string | null
        }
        ComputedFields: never
        Insert: {
          activation?: string | null
          category?: string | null
          coach_rationale?: string[] | null
          community_hidden?: boolean | null
          community_source_id?: string | null
          completed_at?: string | null
          cool_down?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          description_html?: string | null
          difficulty_label?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          finisher?: string | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions?: string | null
          instructions_html?: string | null
          is_favorite?: boolean | null
          is_shared?: boolean | null
          is_wod?: boolean | null
          location?: string | null
          main_workout?: string | null
          mood?: string | null
          name?: string | null
          needs_review?: boolean | null
          plan?: Json | null
          rating?: number | null
          rationale?: string | null
          review_warnings?: string[] | null
          scheduled_at?: string | null
          serial?: number | null
          shared_at?: string | null
          soft_tissue?: string | null
          status?: string | null
          tips?: string[] | null
          tips_html?: string | null
          updated_at?: string | null
          user_id?: string | null
          user_note?: string | null
          warm_up?: string | null
          wod_cycle_day?: number | null
          wod_date?: string | null
          wod_variant?: string | null
        }
        Update: {
          activation?: string | null
          category?: string | null
          coach_rationale?: string[] | null
          community_hidden?: boolean | null
          community_source_id?: string | null
          completed_at?: string | null
          cool_down?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          description_html?: string | null
          difficulty_label?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          finisher?: string | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions?: string | null
          instructions_html?: string | null
          is_favorite?: boolean | null
          is_shared?: boolean | null
          is_wod?: boolean | null
          location?: string | null
          main_workout?: string | null
          mood?: string | null
          name?: string | null
          needs_review?: boolean | null
          plan?: Json | null
          rating?: number | null
          rationale?: string | null
          review_warnings?: string[] | null
          scheduled_at?: string | null
          serial?: number | null
          shared_at?: string | null
          soft_tissue?: string | null
          status?: string | null
          tips?: string[] | null
          tips_html?: string | null
          updated_at?: string | null
          user_id?: string | null
          user_note?: string | null
          warm_up?: string | null
          wod_cycle_day?: number | null
          wod_date?: string | null
          wod_variant?: string | null
        }
        Relationships: []
      }
      badge_definitions: {
        Row: {
          category: string
          created_at: string
          description: string
          icon: string
          id: string
          is_active: boolean
          name: string
          points: number
          sort_order: number
          threshold: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description?: string
          icon?: string
          id: string
          is_active?: boolean
          name: string
          points?: number
          sort_order?: number
          threshold?: number
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          points?: number
          sort_order?: number
          threshold?: number
          updated_at?: string
        }
        Relationships: []
      }
      blog_article_revisions: {
        Row: {
          article_id: string
          content: string
          created_at: string
          excerpt: string | null
          id: string
          reason: string
          sources_used: number
          title: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          content: string
          created_at?: string
          excerpt?: string | null
          id?: string
          reason?: string
          sources_used?: number
          title: string
        }
        Update: {
          article_id?: string
          content?: string
          created_at?: string
          excerpt?: string | null
          id?: string
          reason?: string
          sources_used?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "blog_article_revisions_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "blog_articles"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_articles: {
        Row: {
          author_credentials: string
          author_id: string | null
          author_name: string
          category: string
          content: string
          created_at: string
          excerpt: string | null
          focus_keyphrase: string | null
          id: string
          image_alt: string | null
          image_url: string | null
          is_published: boolean
          origin: string
          published_at: string | null
          read_time: string | null
          seo_content_hash: string | null
          seo_description: string | null
          seo_faq: Json | null
          seo_keywords: string[] | null
          seo_optimized_at: string | null
          seo_title: string | null
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_credentials?: string
          author_id?: string | null
          author_name?: string
          category?: string
          content: string
          created_at?: string
          excerpt?: string | null
          focus_keyphrase?: string | null
          id?: string
          image_alt?: string | null
          image_url?: string | null
          is_published?: boolean
          origin?: string
          published_at?: string | null
          read_time?: string | null
          seo_content_hash?: string | null
          seo_description?: string | null
          seo_faq?: Json | null
          seo_keywords?: string[] | null
          seo_optimized_at?: string | null
          seo_title?: string | null
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          author_credentials?: string
          author_id?: string | null
          author_name?: string
          category?: string
          content?: string
          created_at?: string
          excerpt?: string | null
          focus_keyphrase?: string | null
          id?: string
          image_alt?: string | null
          image_url?: string | null
          is_published?: boolean
          origin?: string
          published_at?: string | null
          read_time?: string | null
          seo_content_hash?: string | null
          seo_description?: string | null
          seo_faq?: Json | null
          seo_keywords?: string[] | null
          seo_optimized_at?: string | null
          seo_title?: string | null
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      broadcast_email_sends: {
        Row: {
          dedupe_key: string
          sent_at: string
          state: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          dedupe_key: string
          sent_at?: string
          state?: string
          user_id: string
        }
        Update: {
          dedupe_key?: string
          sent_at?: string
          state?: string
          user_id?: string
        }
        Relationships: []
      }
      community_comments: {
        Row: {
          body: string
          created_at: string
          deleted_at: string | null
          id: string
          updated_at: string
          user_id: string
          workout_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          updated_at?: string
          user_id: string
          workout_id: string
        }
        Update: {
          body?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          updated_at?: string
          user_id?: string
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_comments_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "community_workouts_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_comments_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_completions: {
        Row: {
          completed_at: string
          copy_workout_id: string | null
          id: string
          user_id: string
          workout_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          copy_workout_id?: string | null
          id?: string
          user_id: string
          workout_id: string
        }
        Update: {
          completed_at?: string
          copy_workout_id?: string | null
          id?: string
          user_id?: string
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_completions_copy_workout_id_fkey"
            columns: ["copy_workout_id"]
            isOneToOne: true
            referencedRelation: "community_workouts_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_completions_copy_workout_id_fkey"
            columns: ["copy_workout_id"]
            isOneToOne: true
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_completions_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "community_workouts_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_completions_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_ratings: {
        Row: {
          created_at: string
          id: string
          updated_at: string
          user_id: string
          value: number
          workout_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
          value: number
          workout_id: string
        }
        Update: {
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
          value?: number
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_ratings_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "community_workouts_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_ratings_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_reactions: {
        Row: {
          created_at: string
          id: string
          updated_at: string
          user_id: string
          value: number
          workout_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
          value: number
          workout_id: string
        }
        Update: {
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
          value?: number
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_reactions_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "community_workouts_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_reactions_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_reports: {
        Row: {
          created_at: string
          id: string
          reason: string | null
          reporter_id: string
          status: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason?: string | null
          reporter_id: string
          status?: string
          target_id: string
          target_type: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string | null
          reporter_id?: string
          status?: string
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      cron_jobs: {
        Row: {
          content: NonNullable<Json>
          enabled: boolean
          hour: number
          key: string
          last_run_on: string | null
          minute: number
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          enabled?: boolean
          hour?: number
          key: string
          last_run_on?: string | null
          minute?: number
          timezone?: string
          updated_at?: string
        }
        Update: {
          content?: NonNullable<Json>
          enabled?: boolean
          hour?: number
          key?: string
          last_run_on?: string | null
          minute?: number
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      cron_runs: {
        Row: {
          changed: boolean
          details: NonNullable<Json>
          id: string
          job_key: string
          ran_at: string
          status: string
          summary: string | null
          trigger: string
        }
        ComputedFields: never
        Insert: {
          changed?: boolean
          details?: NonNullable<Json>
          id?: string
          job_key: string
          ran_at?: string
          status?: string
          summary?: string | null
          trigger?: string
        }
        Update: {
          changed?: boolean
          details?: NonNullable<Json>
          id?: string
          job_key?: string
          ran_at?: string
          status?: string
          summary?: string | null
          trigger?: string
        }
        Relationships: []
      }
      error_events: {
        Row: {
          alerted_at: string | null
          created_at: string
          details: NonNullable<Json>
          group_key: string
          id: string
          kind: string
          last_seen_at: string
          message: string
          occurrences: number
          resolved_at: string | null
          route: string | null
          severity: string
          source: string | null
          updated_at: string
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          alerted_at?: string | null
          created_at?: string
          details?: NonNullable<Json>
          group_key: string
          id?: string
          kind?: string
          last_seen_at?: string
          message: string
          occurrences?: number
          resolved_at?: string | null
          route?: string | null
          severity?: string
          source?: string | null
          updated_at?: string
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          alerted_at?: string | null
          created_at?: string
          details?: NonNullable<Json>
          group_key?: string
          id?: string
          kind?: string
          last_seen_at?: string
          message?: string
          occurrences?: number
          resolved_at?: string | null
          route?: string | null
          severity?: string
          source?: string | null
          updated_at?: string
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      exercises: {
        Row: {
          body_part: string | null
          body_region: string | null
          category: string | null
          created_at: string
          description: string | null
          difficulty: string | null
          equipment: string | null
          frame_end_path: string | null
          frame_start_path: string | null
          gif_path: string | null
          id: string
          instructions: string[]
          is_active: boolean
          movement_pattern: string | null
          name: string
          secondary_muscles: string[]
          slug: string | null
          smarty_tags: string[]
          tags: string[]
          target_muscle: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body_part?: string | null
          body_region?: string | null
          category?: string | null
          created_at?: string
          description?: string | null
          difficulty?: string | null
          equipment?: string | null
          frame_end_path?: string | null
          frame_start_path?: string | null
          gif_path?: string | null
          id: string
          instructions?: string[]
          is_active?: boolean
          movement_pattern?: string | null
          name: string
          secondary_muscles?: string[]
          slug?: string | null
          smarty_tags?: string[]
          tags?: string[]
          target_muscle?: string | null
          updated_at?: string
        }
        Update: {
          body_part?: string | null
          body_region?: string | null
          category?: string | null
          created_at?: string
          description?: string | null
          difficulty?: string | null
          equipment?: string | null
          frame_end_path?: string | null
          frame_start_path?: string | null
          gif_path?: string | null
          id?: string
          instructions?: string[]
          is_active?: boolean
          movement_pattern?: string | null
          name?: string
          secondary_muscles?: string[]
          slug?: string | null
          smarty_tags?: string[]
          tags?: string[]
          target_muscle?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      generation_sessions: {
        Row: {
          created_at: string
          credits_total: number
          credits_used: number
          duration_weeks: number
          id: string
          questionnaire_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credits_total?: number
          credits_used?: number
          duration_weeks?: number
          id?: string
          questionnaire_id: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          credits_total?: number
          credits_used?: number
          duration_weeks?: number
          id?: string
          questionnaire_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "generation_sessions_questionnaire_id_fkey"
            columns: ["questionnaire_id"]
            isOneToOne: false
            referencedRelation: "questionnaires"
            referencedColumns: ["id"]
          },
        ]
      }
      gift_expiry_sends: {
        Row: {
          attempts: number
          email_done_at: string | null
          gift_id: string
          inbox_done_at: string | null
          lease_until: string | null
          stage: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          email_done_at?: string | null
          gift_id: string
          inbox_done_at?: string | null
          lease_until?: string | null
          stage: string
        }
        Update: {
          attempts?: number
          email_done_at?: string | null
          gift_id?: string
          inbox_done_at?: string | null
          lease_until?: string | null
          stage?: string
        }
        Relationships: [
          {
            foreignKeyName: "gift_expiry_sends_gift_id_fkey"
            columns: ["gift_id"]
            isOneToOne: false
            referencedRelation: "smarty_gifts"
            referencedColumns: ["id"]
          },
        ]
      }
      insights_inbox_sends: {
        Row: {
          sent_at: string
          user_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          sent_at?: string
          user_id: string
          week_start: string
        }
        Update: {
          sent_at?: string
          user_id?: string
          week_start?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          dedupe_key: string | null
          id: string
          kind: string
          read_at: string | null
          title: string
          user_id: string
          workout_id: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          dedupe_key?: string | null
          id?: string
          kind?: string
          read_at?: string | null
          title: string
          user_id: string
          workout_id?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string
          dedupe_key?: string | null
          id?: string
          kind?: string
          read_at?: string | null
          title?: string
          user_id?: string
          workout_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "community_workouts_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_commissions: {
        Row: {
          commission_cents: number
          created_at: string
          currency: string
          environment: string
          gross_cents: number
          id: string
          invoice_id: string
          kind: string
          net_cents: number
          paid_at: string
          partner_id: string
          subscription_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          commission_cents: number
          created_at?: string
          currency?: string
          environment: string
          gross_cents: number
          id?: string
          invoice_id: string
          kind?: string
          net_cents: number
          paid_at?: string
          partner_id: string
          subscription_id?: string | null
          user_id: string
        }
        Update: {
          commission_cents?: number
          created_at?: string
          currency?: string
          environment?: string
          gross_cents?: number
          id?: string
          invoice_id?: string
          kind?: string
          net_cents?: number
          paid_at?: string
          partner_id?: string
          subscription_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_commissions_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_contacts: {
        Row: {
          country: string | null
          created_at: string
          email: string | null
          followers: string | null
          id: string
          instagram: string | null
          name: string
          niche: string | null
          notes: string | null
          partner_id: string | null
          status: string
          tiktok: string | null
          updated_at: string
          youtube: string | null
        }
        ComputedFields: never
        Insert: {
          country?: string | null
          created_at?: string
          email?: string | null
          followers?: string | null
          id?: string
          instagram?: string | null
          name: string
          niche?: string | null
          notes?: string | null
          partner_id?: string | null
          status?: string
          tiktok?: string | null
          updated_at?: string
          youtube?: string | null
        }
        Update: {
          country?: string | null
          created_at?: string
          email?: string | null
          followers?: string | null
          id?: string
          instagram?: string | null
          name?: string
          niche?: string | null
          notes?: string | null
          partner_id?: string | null
          status?: string
          tiktok?: string | null
          updated_at?: string
          youtube?: string | null
        }
        Relationships: []
      }
      partner_payouts: {
        Row: {
          amount_cents: number
          created_at: string
          id: string
          method: string
          notes: string | null
          paid_at: string
          partner_id: string
          period_label: string | null
          receipt_number: string
          reference: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          id?: string
          method: string
          notes?: string | null
          paid_at?: string
          partner_id: string
          period_label?: string | null
          receipt_number: string
          reference?: string | null
        }
        Update: {
          amount_cents?: number
          created_at?: string
          id?: string
          method?: string
          notes?: string | null
          paid_at?: string
          partner_id?: string
          period_label?: string | null
          receipt_number?: string
          reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_payouts_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_referrals: {
        Row: {
          code: string
          created_at: string
          partner_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          partner_id: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          partner_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_referrals_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      partners: {
        Row: {
          click_count: number
          code: string
          created_at: string
          email: string
          id: string
          instagram: string | null
          media_kit_url: string | null
          name: string
          notes: string | null
          share_rate: number
          status: string
          tiktok: string | null
          updated_at: string
          user_id: string | null
          vat_rate: number
        }
        ComputedFields: never
        Insert: {
          click_count?: number
          code: string
          created_at?: string
          email: string
          id?: string
          instagram?: string | null
          media_kit_url?: string | null
          name: string
          notes?: string | null
          share_rate?: number
          status?: string
          tiktok?: string | null
          updated_at?: string
          user_id?: string | null
          vat_rate?: number
        }
        Update: {
          click_count?: number
          code?: string
          created_at?: string
          email?: string
          id?: string
          instagram?: string | null
          media_kit_url?: string | null
          name?: string
          notes?: string | null
          share_rate?: number
          status?: string
          tiktok?: string | null
          updated_at?: string
          user_id?: string | null
          vat_rate?: number
        }
        Relationships: []
      }
      personal_records: {
        Row: {
          achieved_at: string
          created_at: string
          id: string
          label: string
          metric: string
          user_id: string
          value: number
          workout_id: string | null
        }
        ComputedFields: never
        Insert: {
          achieved_at?: string
          created_at?: string
          id?: string
          label: string
          metric?: string
          user_id: string
          value: number
          workout_id?: string | null
        }
        Update: {
          achieved_at?: string
          created_at?: string
          id?: string
          label?: string
          metric?: string
          user_id?: string
          value?: number
          workout_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "personal_records_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "community_workouts_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personal_records_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      premium_email_history: {
        Row: {
          email: string
          first_premium_at: string
        }
        ComputedFields: never
        Insert: {
          email: string
          first_premium_at?: string
        }
        Update: {
          email?: string
          first_premium_at?: string
        }
        Relationships: []
      }
      premium_user_history: {
        Row: {
          first_premium_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          first_premium_at?: string
          user_id: string
        }
        Update: {
          first_premium_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          age: number | null
          auto_workout_enabled: boolean
          auto_workout_hour: number
          avatar_url: string | null
          bonus_credits: number
          created_at: string
          disliked_exercise_ids: string[]
          disliked_exercises: string[]
          display_name: string | null
          email: string | null
          email_new_articles: boolean
          email_new_workouts: boolean
          email_shared_workouts: boolean
          email_weekly_insights: boolean
          experience: string | null
          favorite_exercise_ids: string[]
          favorite_exercises: string[]
          fitness_level: string | null
          gender: string | null
          health_acknowledged_at: string | null
          height_cm: number | null
          id: string
          last_auto_workout_on: string | null
          last_motivation_on: string | null
          limitation_clearance: boolean
          limitations: string[]
          motivation_hour: number
          notify_motivation: boolean
          onboarded: boolean
          preferred_categories: string[]
          preferred_environment: string | null
          preferred_equipment: string[]
          pregnancy_stage: string | null
          primary_goal: string | null
          readiness_answers: NonNullable<Json>
          readiness_warning_acknowledged_at: string | null
          secondary_goal: string | null
          timezone: string
          training_frequency: number | null
          typical_duration_min: number | null
          updated_at: string
          use_library_preferences: boolean
          weight_kg: number | null
          wod_level: string
          wod_mode: boolean
          wod_renews_at: string | null
          wod_subscribed_at: string | null
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          auto_workout_enabled?: boolean
          auto_workout_hour?: number
          avatar_url?: string | null
          bonus_credits?: number
          created_at?: string
          disliked_exercise_ids?: string[]
          disliked_exercises?: string[]
          display_name?: string | null
          email?: string | null
          email_new_articles?: boolean
          email_new_workouts?: boolean
          email_shared_workouts?: boolean
          email_weekly_insights?: boolean
          experience?: string | null
          favorite_exercise_ids?: string[]
          favorite_exercises?: string[]
          fitness_level?: string | null
          gender?: string | null
          health_acknowledged_at?: string | null
          height_cm?: number | null
          id: string
          last_auto_workout_on?: string | null
          last_motivation_on?: string | null
          limitation_clearance?: boolean
          limitations?: string[]
          motivation_hour?: number
          notify_motivation?: boolean
          onboarded?: boolean
          preferred_categories?: string[]
          preferred_environment?: string | null
          preferred_equipment?: string[]
          pregnancy_stage?: string | null
          primary_goal?: string | null
          readiness_answers?: NonNullable<Json>
          readiness_warning_acknowledged_at?: string | null
          secondary_goal?: string | null
          timezone?: string
          training_frequency?: number | null
          typical_duration_min?: number | null
          updated_at?: string
          use_library_preferences?: boolean
          weight_kg?: number | null
          wod_level?: string
          wod_mode?: boolean
          wod_renews_at?: string | null
          wod_subscribed_at?: string | null
        }
        Update: {
          age?: number | null
          auto_workout_enabled?: boolean
          auto_workout_hour?: number
          avatar_url?: string | null
          bonus_credits?: number
          created_at?: string
          disliked_exercise_ids?: string[]
          disliked_exercises?: string[]
          display_name?: string | null
          email?: string | null
          email_new_articles?: boolean
          email_new_workouts?: boolean
          email_shared_workouts?: boolean
          email_weekly_insights?: boolean
          experience?: string | null
          favorite_exercise_ids?: string[]
          favorite_exercises?: string[]
          fitness_level?: string | null
          gender?: string | null
          health_acknowledged_at?: string | null
          height_cm?: number | null
          id?: string
          last_auto_workout_on?: string | null
          last_motivation_on?: string | null
          limitation_clearance?: boolean
          limitations?: string[]
          motivation_hour?: number
          notify_motivation?: boolean
          onboarded?: boolean
          preferred_categories?: string[]
          preferred_environment?: string | null
          preferred_equipment?: string[]
          pregnancy_stage?: string | null
          primary_goal?: string | null
          readiness_answers?: NonNullable<Json>
          readiness_warning_acknowledged_at?: string | null
          secondary_goal?: string | null
          timezone?: string
          training_frequency?: number | null
          typical_duration_min?: number | null
          updated_at?: string
          use_library_preferences?: boolean
          weight_kg?: number | null
          wod_level?: string
          wod_mode?: boolean
          wod_renews_at?: string | null
          wod_subscribed_at?: string | null
        }
        Relationships: []
      }
      public_profiles: {
        Row: {
          avatar_url: string | null
          display_name: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          display_name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          display_name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "public_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      public_user_progress: {
        Row: {
          badge_points: number
          current_streak: number
          longest_streak: number
          score: number
          subscription_months: number
          updated_at: string
          user_id: string
          workouts_completed: number
          workouts_generated: number
        }
        ComputedFields: never
        Insert: {
          badge_points?: number
          current_streak?: number
          longest_streak?: number
          score?: number
          subscription_months?: number
          updated_at?: string
          user_id: string
          workouts_completed?: number
          workouts_generated?: number
        }
        Update: {
          badge_points?: number
          current_streak?: number
          longest_streak?: number
          score?: number
          subscription_months?: number
          updated_at?: string
          user_id?: string
          workouts_completed?: number
          workouts_generated?: number
        }
        Relationships: [
          {
            foreignKeyName: "public_user_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          created_at: string
          id: string
          last_seen_at: string
          platform: string
          token: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_seen_at?: string
          platform?: string
          token: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_seen_at?: string
          platform?: string
          token?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      questionnaires: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          duration_weeks: number | null
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: NonNullable<Json>
          duration_weeks?: number | null
          id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          duration_weeks?: number | null
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      seo_indexnow_queue: {
        Row: {
          attempts: number
          changed_at: string
          last_error: string | null
          retry_at: string
          state: string
          submitted_at: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          changed_at?: string
          last_error?: string | null
          retry_at?: string
          state?: string
          submitted_at?: string | null
          url: string
        }
        Update: {
          attempts?: number
          changed_at?: string
          last_error?: string | null
          retry_at?: string
          state?: string
          submitted_at?: string | null
          url?: string
        }
        Relationships: []
      }
      seo_state: {
        Row: {
          data: NonNullable<Json>
          key: string
          lease_until: string | null
          paused_at: string | null
          paused_reason: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          data?: NonNullable<Json>
          key: string
          lease_until?: string | null
          paused_at?: string | null
          paused_reason?: string | null
          updated_at?: string
        }
        Update: {
          data?: NonNullable<Json>
          key?: string
          lease_until?: string | null
          paused_at?: string | null
          paused_reason?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      set_logs: {
        Row: {
          attempt: number
          completed_at: string
          created_at: string
          distance_m: number | null
          exercise_id: string | null
          exercise_name: string
          id: string
          interval_index: number | null
          metric: string | null
          partial: boolean
          planned_reps: number | null
          planned_seconds: number | null
          planned_weight_kg: number | null
          reps: number | null
          rounds: number | null
          rpe: number | null
          seconds: number | null
          section: string | null
          set_number: number
          step_index: number
          user_id: string
          weight_kg: number | null
          workout_id: string
        }
        ComputedFields: never
        Insert: {
          attempt?: number
          completed_at?: string
          created_at?: string
          distance_m?: number | null
          exercise_id?: string | null
          exercise_name: string
          id?: string
          interval_index?: number | null
          metric?: string | null
          partial?: boolean
          planned_reps?: number | null
          planned_seconds?: number | null
          planned_weight_kg?: number | null
          reps?: number | null
          rounds?: number | null
          rpe?: number | null
          seconds?: number | null
          section?: string | null
          set_number?: number
          step_index?: number
          user_id: string
          weight_kg?: number | null
          workout_id: string
        }
        Update: {
          attempt?: number
          completed_at?: string
          created_at?: string
          distance_m?: number | null
          exercise_id?: string | null
          exercise_name?: string
          id?: string
          interval_index?: number | null
          metric?: string | null
          partial?: boolean
          planned_reps?: number | null
          planned_seconds?: number | null
          planned_weight_kg?: number | null
          reps?: number | null
          rounds?: number | null
          rpe?: number | null
          seconds?: number | null
          section?: string | null
          set_number?: number
          step_index?: number
          user_id?: string
          weight_kg?: number | null
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "set_logs_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "community_workouts_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "set_logs_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      site_visits: {
        Row: {
          created_at: string
          id: string
          path: string
          referrer_host: string | null
          session_id: string
          source: string
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          path: string
          referrer_host?: string | null
          session_id: string
          source: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          path?: string
          referrer_host?: string | null
          session_id?: string
          source?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: []
      }
      smarty_checkins: {
        Row: {
          checkin_date: string
          created_at: string
          daily_smarty_score: number | null
          day_strain: number | null
          day_strain_score: number | null
          hydration_liters: number | null
          hydration_score: number | null
          id: string
          mood_rating: number | null
          mood_score: number | null
          morning_completed: boolean
          morning_completed_at: string | null
          morning_modal_shown: boolean
          movement_score: number | null
          night_completed: boolean
          night_completed_at: string | null
          night_modal_shown: boolean
          protein_level: number | null
          protein_score_norm: number | null
          readiness_score: number | null
          readiness_score_norm: number | null
          score_category: string | null
          sleep_hours: number | null
          sleep_quality: number | null
          sleep_score: number | null
          soreness_rating: number | null
          soreness_score: number | null
          status: string
          steps_bucket: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checkin_date: string
          created_at?: string
          daily_smarty_score?: number | null
          day_strain?: number | null
          day_strain_score?: number | null
          hydration_liters?: number | null
          hydration_score?: number | null
          id?: string
          mood_rating?: number | null
          mood_score?: number | null
          morning_completed?: boolean
          morning_completed_at?: string | null
          morning_modal_shown?: boolean
          movement_score?: number | null
          night_completed?: boolean
          night_completed_at?: string | null
          night_modal_shown?: boolean
          protein_level?: number | null
          protein_score_norm?: number | null
          readiness_score?: number | null
          readiness_score_norm?: number | null
          score_category?: string | null
          sleep_hours?: number | null
          sleep_quality?: number | null
          sleep_score?: number | null
          soreness_rating?: number | null
          soreness_score?: number | null
          status?: string
          steps_bucket?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          checkin_date?: string
          created_at?: string
          daily_smarty_score?: number | null
          day_strain?: number | null
          day_strain_score?: number | null
          hydration_liters?: number | null
          hydration_score?: number | null
          id?: string
          mood_rating?: number | null
          mood_score?: number | null
          morning_completed?: boolean
          morning_completed_at?: string | null
          morning_modal_shown?: boolean
          movement_score?: number | null
          night_completed?: boolean
          night_completed_at?: string | null
          night_modal_shown?: boolean
          protein_level?: number | null
          protein_score_norm?: number | null
          readiness_score?: number | null
          readiness_score_norm?: number | null
          score_category?: string | null
          sleep_hours?: number | null
          sleep_quality?: number | null
          sleep_score?: number | null
          soreness_rating?: number | null
          soreness_score?: number | null
          status?: string
          steps_bucket?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      smarty_gifts: {
        Row: {
          buyer_delivered_at: string | null
          buyer_email: string
          buyer_id: string
          checkout_session_id: string | null
          claim_token: string
          claimed_at: string | null
          created_at: string
          environment: string
          id: string
          next_reminder_at: string | null
          paid_at: string | null
          payment_intent_id: string | null
          personal_message: string
          premium_ends_at: string | null
          recipient_delivered_at: string | null
          recipient_email: string
          recipient_id: string | null
          recipient_name: string
          reminder_email_sent_number: number | null
          reminder_lease_until: string | null
          reminder_number: number
          reminders_stopped: boolean
          sender_name: string
          status: string
          updated_at: string
          welcome_sent_at: string | null
        }
        ComputedFields: never
        Insert: {
          buyer_delivered_at?: string | null
          buyer_email: string
          buyer_id: string
          checkout_session_id?: string | null
          claim_token?: string
          claimed_at?: string | null
          created_at?: string
          environment: string
          id?: string
          next_reminder_at?: string | null
          paid_at?: string | null
          payment_intent_id?: string | null
          personal_message: string
          premium_ends_at?: string | null
          recipient_delivered_at?: string | null
          recipient_email: string
          recipient_id?: string | null
          recipient_name: string
          reminder_email_sent_number?: number | null
          reminder_lease_until?: string | null
          reminder_number?: number
          reminders_stopped?: boolean
          sender_name: string
          status?: string
          updated_at?: string
          welcome_sent_at?: string | null
        }
        Update: {
          buyer_delivered_at?: string | null
          buyer_email?: string
          buyer_id?: string
          checkout_session_id?: string | null
          claim_token?: string
          claimed_at?: string | null
          created_at?: string
          environment?: string
          id?: string
          next_reminder_at?: string | null
          paid_at?: string | null
          payment_intent_id?: string | null
          personal_message?: string
          premium_ends_at?: string | null
          recipient_delivered_at?: string | null
          recipient_email?: string
          recipient_id?: string | null
          recipient_name?: string
          reminder_email_sent_number?: number | null
          reminder_lease_until?: string | null
          reminder_number?: number
          reminders_stopped?: boolean
          sender_name?: string
          status?: string
          updated_at?: string
          welcome_sent_at?: string | null
        }
        Relationships: []
      }
      smarty_rituals: {
        Row: {
          created_at: string
          evening_content: string
          id: string
          midday_content: string
          morning_content: string
          position: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evening_content?: string
          id?: string
          midday_content?: string
          morning_content?: string
          position: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          evening_content?: string
          id?: string
          midday_content?: string
          morning_content?: string
          position?: number
          updated_at?: string
        }
        Relationships: []
      }
      smarty_workout_fix_staging_20261108: {
        Row: {
          id: string
          new_main_workout: string
          old_md5: string
        }
        ComputedFields: never
        Insert: {
          id: string
          new_main_workout: string
          old_md5: string
        }
        Update: {
          id?: string
          new_main_workout?: string
          old_md5?: string
        }
        Relationships: []
      }
      smarty_workout_fix_staging_doc_20261108: {
        Row: {
          created_at: string
          id: string
          new_main: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          new_main: string
        }
        Update: {
          created_at?: string
          id?: string
          new_main?: string
        }
        Relationships: []
      }
      smarty_workout_fix_staging_running_20261108: {
        Row: {
          id: string
          new_main_workout: string
          old_md5: string
        }
        ComputedFields: never
        Insert: {
          id: string
          new_main_workout: string
          old_md5: string
        }
        Update: {
          id?: string
          new_main_workout?: string
          old_md5?: string
        }
        Relationships: []
      }
      smarty_workout_fix_staging_running2_20261108: {
        Row: {
          id: string
          new_main_workout: string
          old_md5: string
        }
        ComputedFields: never
        Insert: {
          id: string
          new_main_workout: string
          old_md5: string
        }
        Update: {
          id?: string
          new_main_workout?: string
          old_md5?: string
        }
        Relationships: []
      }
      smarty_workouts: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          description_html: string | null
          difficulty_stars: number
          duration_label: string | null
          duration_min: number
          equipment: string[]
          focus: string | null
          format: string | null
          id: string
          image_url: string | null
          instructions_html: string | null
          is_visible: boolean
          legacy_id: string | null
          location: string | null
          main_workout: string | null
          name: string
          slug: string | null
          sort_order: number
          tips_html: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number
          duration_label?: string | null
          duration_min?: number
          equipment?: string[]
          focus?: string | null
          format?: string | null
          id?: string
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name: string
          slug?: string | null
          sort_order?: number
          tips_html?: string | null
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number
          duration_label?: string | null
          duration_min?: number
          equipment?: string[]
          focus?: string | null
          format?: string | null
          id?: string
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string
          slug?: string | null
          sort_order?: number
          tips_html?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      smarty_workouts_backup_conditioning_20261004: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description_html: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions_html: string | null
          is_visible: boolean | null
          legacy_id: string | null
          location: string | null
          main_workout: string | null
          name: string | null
          sort_order: number | null
          tips_html: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      smarty_workouts_backup_conditioning_fix_20261108: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description_html: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions_html: string | null
          is_visible: boolean | null
          legacy_id: string | null
          location: string | null
          main_workout: string | null
          name: string | null
          slug: string | null
          sort_order: number | null
          tips_html: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          slug?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          slug?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      smarty_workouts_backup_doc_corrections_20261108: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description_html: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions_html: string | null
          is_visible: boolean | null
          legacy_id: string | null
          location: string | null
          main_workout: string | null
          name: string | null
          slug: string | null
          sort_order: number | null
          tips_html: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          slug?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          slug?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      smarty_workouts_backup_finisher_formats_20261013: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description_html: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions_html: string | null
          is_visible: boolean | null
          legacy_id: string | null
          location: string | null
          main_workout: string | null
          name: string | null
          sort_order: number | null
          tips_html: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      smarty_workouts_backup_finishers_20261013: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description_html: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions_html: string | null
          is_visible: boolean | null
          legacy_id: string | null
          location: string | null
          main_workout: string | null
          name: string | null
          sort_order: number | null
          tips_html: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      smarty_workouts_backup_mobility_lists_20261004: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description_html: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions_html: string | null
          is_visible: boolean | null
          legacy_id: string | null
          location: string | null
          main_workout: string | null
          name: string | null
          sort_order: number | null
          tips_html: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      smarty_workouts_backup_muscle_match_20261014: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description_html: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions_html: string | null
          is_visible: boolean | null
          legacy_id: string | null
          location: string | null
          main_workout: string | null
          name: string | null
          sort_order: number | null
          tips_html: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      smarty_workouts_backup_muscle_spread_20261014: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description_html: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions_html: string | null
          is_visible: boolean | null
          legacy_id: string | null
          location: string | null
          main_workout: string | null
          name: string | null
          sort_order: number | null
          tips_html: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      smarty_workouts_backup_pilates_20261004: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description_html: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions_html: string | null
          is_visible: boolean | null
          legacy_id: string | null
          location: string | null
          main_workout: string | null
          name: string | null
          sort_order: number | null
          tips_html: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      smarty_workouts_backup_plain_pictures_20261014: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description_html: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions_html: string | null
          is_visible: boolean | null
          legacy_id: string | null
          location: string | null
          main_workout: string | null
          name: string | null
          sort_order: number | null
          tips_html: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      smarty_workouts_backup_premigration_20261002: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description_html: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions_html: string | null
          is_visible: boolean | null
          legacy_id: string | null
          location: string | null
          main_workout: string | null
          name: string | null
          sort_order: number | null
          tips_html: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      smarty_workouts_backup_push_spread_20261014: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description_html: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions_html: string | null
          is_visible: boolean | null
          legacy_id: string | null
          location: string | null
          main_workout: string | null
          name: string | null
          sort_order: number | null
          tips_html: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      smarty_workouts_backup_running_complex_20261108: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description_html: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions_html: string | null
          is_visible: boolean | null
          legacy_id: string | null
          location: string | null
          main_workout: string | null
          name: string | null
          slug: string | null
          sort_order: number | null
          tips_html: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          slug?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          slug?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      smarty_workouts_backup_strength_20261004: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description_html: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions_html: string | null
          is_visible: boolean | null
          legacy_id: string | null
          location: string | null
          main_workout: string | null
          name: string | null
          sort_order: number | null
          tips_html: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      smarty_workouts_backup_strength_lists_20261004: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description_html: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions_html: string | null
          is_visible: boolean | null
          legacy_id: string | null
          location: string | null
          main_workout: string | null
          name: string | null
          sort_order: number | null
          tips_html: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      smarty_workouts_backup_swing360_20261029: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description_html: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions_html: string | null
          is_visible: boolean | null
          legacy_id: string | null
          location: string | null
          main_workout: string | null
          name: string | null
          slug: string | null
          sort_order: number | null
          tips_html: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          slug?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          slug?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      smarty_workouts_backup_tabata_20261013: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description_html: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions_html: string | null
          is_visible: boolean | null
          legacy_id: string | null
          location: string | null
          main_workout: string | null
          name: string | null
          sort_order: number | null
          tips_html: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      smarty_workouts_backup_timed_doses_20261013: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description_html: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions_html: string | null
          is_visible: boolean | null
          legacy_id: string | null
          location: string | null
          main_workout: string | null
          name: string | null
          sort_order: number | null
          tips_html: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description_html?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions_html?: string | null
          is_visible?: boolean | null
          legacy_id?: string | null
          location?: string | null
          main_workout?: string | null
          name?: string | null
          sort_order?: number | null
          tips_html?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      stripe_events: {
        Row: {
          created_at: string
          id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          type: string
        }
        Update: {
          created_at?: string
          id?: string
          type?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          amount_cents: number | null
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          environment: string
          id: string
          last_event_at: number | null
          pending_change_at: string | null
          pending_price_id: string | null
          pending_set_at: string | null
          premium_welcome_sent_at: string | null
          price_id: string | null
          product_id: string | null
          provider: string
          provider_customer_id: string | null
          provider_subscription_id: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number | null
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          last_event_at?: number | null
          pending_change_at?: string | null
          pending_price_id?: string | null
          pending_set_at?: string | null
          premium_welcome_sent_at?: string | null
          price_id?: string | null
          product_id?: string | null
          provider: string
          provider_customer_id?: string | null
          provider_subscription_id?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_cents?: number | null
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          last_event_at?: number | null
          pending_change_at?: string | null
          pending_price_id?: string | null
          pending_set_at?: string | null
          premium_welcome_sent_at?: string | null
          price_id?: string | null
          product_id?: string | null
          provider?: string
          provider_customer_id?: string | null
          provider_subscription_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      support_messages: {
        Row: {
          author_id: string | null
          body: string
          created_at: string
          id: string
          sender: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body: string
          created_at?: string
          id?: string
          sender: string
          thread_id: string
        }
        Update: {
          author_id?: string | null
          body?: string
          created_at?: string
          id?: string
          sender?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "support_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      support_threads: {
        Row: {
          admin_unread: boolean
          created_at: string
          email: string
          id: string
          last_message_at: string
          name: string
          status: string
          subject: string
          updated_at: string
          user_deleted: boolean
          user_id: string | null
          user_unread: boolean
        }
        ComputedFields: never
        Insert: {
          admin_unread?: boolean
          created_at?: string
          email?: string
          id?: string
          last_message_at?: string
          name?: string
          status?: string
          subject?: string
          updated_at?: string
          user_deleted?: boolean
          user_id?: string | null
          user_unread?: boolean
        }
        Update: {
          admin_unread?: boolean
          created_at?: string
          email?: string
          id?: string
          last_message_at?: string
          name?: string
          status?: string
          subject?: string
          updated_at?: string
          user_deleted?: boolean
          user_id?: string | null
          user_unread?: boolean
        }
        Relationships: []
      }
      user_badges: {
        Row: {
          badge_id: string
          badge_name: string
          category: string
          earned_at: string
          id: string
          points: number
          threshold: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge_id: string
          badge_name: string
          category: string
          earned_at?: string
          id?: string
          points?: number
          threshold?: number
          user_id: string
        }
        Update: {
          badge_id?: string
          badge_name?: string
          category?: string
          earned_at?: string
          id?: string
          points?: number
          threshold?: number
          user_id?: string
        }
        Relationships: []
      }
      user_progress: {
        Row: {
          active_days: number
          badge_points: number
          created_at: string
          current_streak: number
          longest_streak: number
          score: number
          score_reached_at: string
          subscription_months: number
          updated_at: string
          user_id: string
          workouts_completed: number
          workouts_generated: number
        }
        ComputedFields: never
        Insert: {
          active_days?: number
          badge_points?: number
          created_at?: string
          current_streak?: number
          longest_streak?: number
          score?: number
          score_reached_at?: string
          subscription_months?: number
          updated_at?: string
          user_id: string
          workouts_completed?: number
          workouts_generated?: number
        }
        Update: {
          active_days?: number
          badge_points?: number
          created_at?: string
          current_streak?: number
          longest_streak?: number
          score?: number
          score_reached_at?: string
          subscription_months?: number
          updated_at?: string
          user_id?: string
          workouts_completed?: number
          workouts_generated?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wod_schedule: {
        Row: {
          category: string
          created_at: string
          cycle_day: number
          difficulty: string | null
          id: string
          slot: string
          smarty_workout_id: string
          source: string
          strength_focus: string | null
          updated_at: string
          wod_date: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          cycle_day: number
          difficulty?: string | null
          id?: string
          slot: string
          smarty_workout_id: string
          source?: string
          strength_focus?: string | null
          updated_at?: string
          wod_date: string
        }
        Update: {
          category?: string
          created_at?: string
          cycle_day?: number
          difficulty?: string | null
          id?: string
          slot?: string
          smarty_workout_id?: string
          source?: string
          strength_focus?: string | null
          updated_at?: string
          wod_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "wod_schedule_smarty_workout_id_fkey"
            columns: ["smarty_workout_id"]
            isOneToOne: false
            referencedRelation: "smarty_workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      wod_selection_ledger: {
        Row: {
          created_at: string
          id: string
          selected_for_date: string
          slot: string
          smarty_workout_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          selected_for_date: string
          slot: string
          smarty_workout_id: string
        }
        Update: {
          created_at?: string
          id?: string
          selected_for_date?: string
          slot?: string
          smarty_workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wod_selection_ledger_smarty_workout_id_fkey"
            columns: ["smarty_workout_id"]
            isOneToOne: false
            referencedRelation: "smarty_workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_feedback: {
        Row: {
          attempt: number
          comment: string | null
          created_at: string
          difficulty_rating: string | null
          enjoyed: string | null
          feeling: string | null
          id: string
          rpe: number | null
          updated_at: string
          user_id: string
          workout_id: string
          would_repeat: string | null
        }
        ComputedFields: never
        Insert: {
          attempt?: number
          comment?: string | null
          created_at?: string
          difficulty_rating?: string | null
          enjoyed?: string | null
          feeling?: string | null
          id?: string
          rpe?: number | null
          updated_at?: string
          user_id: string
          workout_id: string
          would_repeat?: string | null
        }
        Update: {
          attempt?: number
          comment?: string | null
          created_at?: string
          difficulty_rating?: string | null
          enjoyed?: string | null
          feeling?: string | null
          id?: string
          rpe?: number | null
          updated_at?: string
          user_id?: string
          workout_id?: string
          would_repeat?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workout_feedback_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "community_workouts_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_feedback_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_generation_failures: {
        Row: {
          email_dispatched_at: string | null
          email_error: string | null
          email_message_id: string | null
          email_recipient: string | null
          email_status: string | null
          failure_kind: string
          id: string
          occurred_at: string
          read_at: string | null
          reason: string
          refinement_text: string | null
          session_id: string | null
          stage: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          email_dispatched_at?: string | null
          email_error?: string | null
          email_message_id?: string | null
          email_recipient?: string | null
          email_status?: string | null
          failure_kind?: string
          id?: string
          occurred_at?: string
          read_at?: string | null
          reason: string
          refinement_text?: string | null
          session_id?: string | null
          stage?: string
          user_id?: string | null
        }
        Update: {
          email_dispatched_at?: string | null
          email_error?: string | null
          email_message_id?: string | null
          email_recipient?: string | null
          email_status?: string | null
          failure_kind?: string
          id?: string
          occurred_at?: string
          read_at?: string | null
          reason?: string
          refinement_text?: string | null
          session_id?: string | null
          stage?: string
          user_id?: string | null
        }
        Relationships: []
      }
      workout_generation_requests: {
        Row: {
          abandoned_alert_at: string | null
          attempt_count: number
          completed_at: string | null
          created_at: string
          customer_notified_at: string | null
          id: string
          last_error: string | null
          next_retry_at: string | null
          notes: string[]
          recovery_notified_at: string | null
          refinement_text: string | null
          request: NonNullable<Json>
          stage: string
          status: string
          updated_at: string
          user_id: string
          workout_id: string | null
          workout_name: string | null
        }
        ComputedFields: never
        Insert: {
          abandoned_alert_at?: string | null
          attempt_count?: number
          completed_at?: string | null
          created_at?: string
          customer_notified_at?: string | null
          id?: string
          last_error?: string | null
          next_retry_at?: string | null
          notes?: string[]
          recovery_notified_at?: string | null
          refinement_text?: string | null
          request?: NonNullable<Json>
          stage?: string
          status?: string
          updated_at?: string
          user_id: string
          workout_id?: string | null
          workout_name?: string | null
        }
        Update: {
          abandoned_alert_at?: string | null
          attempt_count?: number
          completed_at?: string | null
          created_at?: string
          customer_notified_at?: string | null
          id?: string
          last_error?: string | null
          next_retry_at?: string | null
          notes?: string[]
          recovery_notified_at?: string | null
          refinement_text?: string | null
          request?: NonNullable<Json>
          stage?: string
          status?: string
          updated_at?: string
          user_id?: string
          workout_id?: string | null
          workout_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workout_generation_requests_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "community_workouts_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_generation_requests_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_plans: {
        Row: {
          created_at: string
          id: string
          is_final: boolean
          plan: NonNullable<Json>
          rationale: string | null
          refinement_note: string | null
          session_id: string
          user_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_final?: boolean
          plan: NonNullable<Json>
          rationale?: string | null
          refinement_note?: string | null
          session_id: string
          user_id: string
          version?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_final?: boolean
          plan?: NonNullable<Json>
          rationale?: string | null
          refinement_note?: string | null
          session_id?: string
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "workout_plans_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "generation_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_results: {
        Row: {
          analysis_note: string | null
          attempt: number
          category: string | null
          conditioning_load: number | null
          created_at: string
          data_points: number
          duration_seconds: number | null
          extra_reps: number | null
          finished: boolean | null
          format: string | null
          id: string
          intervals_done: number | null
          intervals_total: number | null
          metric: string | null
          performed_at: string
          prescription_hash: string | null
          rounds: number | null
          rpe: number | null
          strength_load: number | null
          updated_at: string
          user_id: string
          workout_id: string
        }
        ComputedFields: never
        Insert: {
          analysis_note?: string | null
          attempt?: number
          category?: string | null
          conditioning_load?: number | null
          created_at?: string
          data_points?: number
          duration_seconds?: number | null
          extra_reps?: number | null
          finished?: boolean | null
          format?: string | null
          id?: string
          intervals_done?: number | null
          intervals_total?: number | null
          metric?: string | null
          performed_at?: string
          prescription_hash?: string | null
          rounds?: number | null
          rpe?: number | null
          strength_load?: number | null
          updated_at?: string
          user_id: string
          workout_id: string
        }
        Update: {
          analysis_note?: string | null
          attempt?: number
          category?: string | null
          conditioning_load?: number | null
          created_at?: string
          data_points?: number
          duration_seconds?: number | null
          extra_reps?: number | null
          finished?: boolean | null
          format?: string | null
          id?: string
          intervals_done?: number | null
          intervals_total?: number | null
          metric?: string | null
          performed_at?: string
          prescription_hash?: string | null
          rounds?: number | null
          rpe?: number | null
          strength_load?: number | null
          updated_at?: string
          user_id?: string
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_results_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "community_workouts_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_results_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_seo: {
        Row: {
          content_hash: string | null
          created_at: string
          optimized_at: string
          seo_description: string | null
          seo_keywords: string[] | null
          seo_title: string | null
          workout_id: string
        }
        ComputedFields: never
        Insert: {
          content_hash?: string | null
          created_at?: string
          optimized_at?: string
          seo_description?: string | null
          seo_keywords?: string[] | null
          seo_title?: string | null
          workout_id: string
        }
        Update: {
          content_hash?: string | null
          created_at?: string
          optimized_at?: string
          seo_description?: string | null
          seo_keywords?: string[] | null
          seo_title?: string | null
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_seo_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: true
            referencedRelation: "community_workouts_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_seo_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: true
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workouts: {
        Row: {
          activation: string | null
          category: string
          coach_rationale: string[]
          community_hidden: boolean
          community_source_id: string | null
          completed_at: string | null
          cool_down: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          description: string | null
          description_html: string | null
          difficulty_label: string | null
          difficulty_stars: number
          duration_label: string | null
          duration_min: number
          equipment: string[]
          favorited_at: string | null
          finisher: string | null
          focus: string | null
          format: string | null
          id: string
          image_url: string | null
          instructions: string | null
          instructions_html: string | null
          is_favorite: boolean
          is_shared: boolean
          is_wod: boolean
          location: string | null
          main_workout: string | null
          mood: string | null
          name: string
          needs_review: boolean
          plan: NonNullable<Json>
          rating: number | null
          rationale: string | null
          removed_from_logbook: boolean
          review_warnings: string[]
          scheduled_at: string | null
          serial: number
          shared_at: string | null
          soft_tissue: string | null
          status: string
          tips: string[]
          tips_html: string | null
          updated_at: string
          user_id: string
          user_note: string | null
          warm_up: string | null
          wod_cycle_day: number | null
          wod_date: string | null
          wod_variant: string | null
        }
        ComputedFields: never
        Insert: {
          activation?: string | null
          category: string
          coach_rationale?: string[]
          community_hidden?: boolean
          community_source_id?: string | null
          completed_at?: string | null
          cool_down?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          description?: string | null
          description_html?: string | null
          difficulty_label?: string | null
          difficulty_stars?: number
          duration_label?: string | null
          duration_min?: number
          equipment?: string[]
          favorited_at?: string | null
          finisher?: string | null
          focus?: string | null
          format?: string | null
          id?: string
          image_url?: string | null
          instructions?: string | null
          instructions_html?: string | null
          is_favorite?: boolean
          is_shared?: boolean
          is_wod?: boolean
          location?: string | null
          main_workout?: string | null
          mood?: string | null
          name: string
          needs_review?: boolean
          plan?: NonNullable<Json>
          rating?: number | null
          rationale?: string | null
          removed_from_logbook?: boolean
          review_warnings?: string[]
          scheduled_at?: string | null
          serial?: number
          shared_at?: string | null
          soft_tissue?: string | null
          status?: string
          tips?: string[]
          tips_html?: string | null
          updated_at?: string
          user_id: string
          user_note?: string | null
          warm_up?: string | null
          wod_cycle_day?: number | null
          wod_date?: string | null
          wod_variant?: string | null
        }
        Update: {
          activation?: string | null
          category?: string
          coach_rationale?: string[]
          community_hidden?: boolean
          community_source_id?: string | null
          completed_at?: string | null
          cool_down?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          description?: string | null
          description_html?: string | null
          difficulty_label?: string | null
          difficulty_stars?: number
          duration_label?: string | null
          duration_min?: number
          equipment?: string[]
          favorited_at?: string | null
          finisher?: string | null
          focus?: string | null
          format?: string | null
          id?: string
          image_url?: string | null
          instructions?: string | null
          instructions_html?: string | null
          is_favorite?: boolean
          is_shared?: boolean
          is_wod?: boolean
          location?: string | null
          main_workout?: string | null
          mood?: string | null
          name?: string
          needs_review?: boolean
          plan?: NonNullable<Json>
          rating?: number | null
          rationale?: string | null
          removed_from_logbook?: boolean
          review_warnings?: string[]
          scheduled_at?: string | null
          serial?: number
          shared_at?: string | null
          soft_tissue?: string | null
          status?: string
          tips?: string[]
          tips_html?: string | null
          updated_at?: string
          user_id?: string
          user_note?: string | null
          warm_up?: string | null
          wod_cycle_day?: number | null
          wod_date?: string | null
          wod_variant?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workouts_community_source_id_fkey"
            columns: ["community_source_id"]
            isOneToOne: false
            referencedRelation: "community_workouts_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workouts_community_source_id_fkey"
            columns: ["community_source_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workouts_backup_swing360_20261029: {
        Row: {
          activation: string | null
          category: string | null
          coach_rationale: string[] | null
          community_hidden: boolean | null
          community_source_id: string | null
          completed_at: string | null
          cool_down: string | null
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          description: string | null
          description_html: string | null
          difficulty_label: string | null
          difficulty_stars: number | null
          duration_label: string | null
          duration_min: number | null
          equipment: string[] | null
          favorited_at: string | null
          finisher: string | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          instructions: string | null
          instructions_html: string | null
          is_favorite: boolean | null
          is_shared: boolean | null
          is_wod: boolean | null
          location: string | null
          main_workout: string | null
          mood: string | null
          name: string | null
          needs_review: boolean | null
          plan: Json | null
          rating: number | null
          rationale: string | null
          removed_from_logbook: boolean | null
          review_warnings: string[] | null
          scheduled_at: string | null
          serial: number | null
          shared_at: string | null
          soft_tissue: string | null
          status: string | null
          tips: string[] | null
          tips_html: string | null
          updated_at: string | null
          user_id: string | null
          user_note: string | null
          warm_up: string | null
          wod_cycle_day: number | null
          wod_date: string | null
          wod_variant: string | null
        }
        ComputedFields: never
        Insert: {
          activation?: string | null
          category?: string | null
          coach_rationale?: string[] | null
          community_hidden?: boolean | null
          community_source_id?: string | null
          completed_at?: string | null
          cool_down?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          description?: string | null
          description_html?: string | null
          difficulty_label?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          favorited_at?: string | null
          finisher?: string | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions?: string | null
          instructions_html?: string | null
          is_favorite?: boolean | null
          is_shared?: boolean | null
          is_wod?: boolean | null
          location?: string | null
          main_workout?: string | null
          mood?: string | null
          name?: string | null
          needs_review?: boolean | null
          plan?: Json | null
          rating?: number | null
          rationale?: string | null
          removed_from_logbook?: boolean | null
          review_warnings?: string[] | null
          scheduled_at?: string | null
          serial?: number | null
          shared_at?: string | null
          soft_tissue?: string | null
          status?: string | null
          tips?: string[] | null
          tips_html?: string | null
          updated_at?: string | null
          user_id?: string | null
          user_note?: string | null
          warm_up?: string | null
          wod_cycle_day?: number | null
          wod_date?: string | null
          wod_variant?: string | null
        }
        Update: {
          activation?: string | null
          category?: string | null
          coach_rationale?: string[] | null
          community_hidden?: boolean | null
          community_source_id?: string | null
          completed_at?: string | null
          cool_down?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          description?: string | null
          description_html?: string | null
          difficulty_label?: string | null
          difficulty_stars?: number | null
          duration_label?: string | null
          duration_min?: number | null
          equipment?: string[] | null
          favorited_at?: string | null
          finisher?: string | null
          focus?: string | null
          format?: string | null
          id?: string | null
          image_url?: string | null
          instructions?: string | null
          instructions_html?: string | null
          is_favorite?: boolean | null
          is_shared?: boolean | null
          is_wod?: boolean | null
          location?: string | null
          main_workout?: string | null
          mood?: string | null
          name?: string | null
          needs_review?: boolean | null
          plan?: Json | null
          rating?: number | null
          rationale?: string | null
          removed_from_logbook?: boolean | null
          review_warnings?: string[] | null
          scheduled_at?: string | null
          serial?: number | null
          shared_at?: string | null
          soft_tissue?: string | null
          status?: string | null
          tips?: string[] | null
          tips_html?: string | null
          updated_at?: string | null
          user_id?: string | null
          user_note?: string | null
          warm_up?: string | null
          wod_cycle_day?: number | null
          wod_date?: string | null
          wod_variant?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      community_badges_public: {
        Row: {
          badge_id: string | null
          badge_name: string | null
          category: string | null
          earned_at: string | null
          icon: string | null
          points: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      community_comments_public: {
        Row: {
          author_avatar: string | null
          author_name: string | null
          body: string | null
          created_at: string | null
          id: string | null
          user_id: string | null
          workout_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "community_comments_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "community_workouts_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_comments_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_members_public: {
        Row: {
          avatar_url: string | null
          badge_points: number | null
          current_streak: number | null
          display_name: string | null
          longest_streak: number | null
          received_comments: number | null
          received_completions: number | null
          received_likes: number | null
          score: number | null
          subscription_months: number | null
          user_id: string | null
          workouts_completed: number | null
          workouts_generated: number | null
          workouts_shared: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "public_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_workouts_public: {
        Row: {
          category: string | null
          comments_count: number | null
          completions: number | null
          created_by: string | null
          creator_avatar: string | null
          creator_completed: number | null
          creator_generated: number | null
          creator_id: string | null
          creator_name: string | null
          creator_score: number | null
          creator_streak: number | null
          description: string | null
          difficulty_stars: number | null
          dislikes: number | null
          duration_min: number | null
          equipment: string[] | null
          focus: string | null
          format: string | null
          id: string | null
          image_url: string | null
          is_wod: boolean | null
          likes: number | null
          location: string | null
          name: string | null
          rating_avg: number | null
          rating_count: number | null
          shared_at: string | null
          unique_completions: number | null
          wod_date: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      claim_gift_expiry_notices: {
        Args: Record<PropertyKey, never>
        Returns: {
          gift_id: string
          stage: string
        }[]
      }
      claim_smarty_gift: {
        Args: { p_email: string; p_token: string; p_user: string }
        Returns: {
          buyer_delivered_at: string | null
          buyer_email: string
          buyer_id: string
          checkout_session_id: string | null
          claim_token: string
          claimed_at: string | null
          created_at: string
          environment: string
          id: string
          next_reminder_at: string | null
          paid_at: string | null
          payment_intent_id: string | null
          personal_message: string
          premium_ends_at: string | null
          recipient_delivered_at: string | null
          recipient_email: string
          recipient_id: string | null
          recipient_name: string
          reminder_email_sent_number: number | null
          reminder_lease_until: string | null
          reminder_number: number
          reminders_stopped: boolean
          sender_name: string
          status: string
          updated_at: string
          welcome_sent_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "smarty_gifts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      has_active_membership: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_app_admin: { Args: { _user_id: string }; Returns: boolean }
      record_partner_click: { Args: { p_code: string }; Returns: undefined }
      reserve_smarty_gift: {
        Args: {
          p_buyer: string
          p_buyer_email: string
          p_email: string
          p_env: string
          p_message: string
          p_name: string
          p_sender: string
        }
        Returns: {
          buyer_delivered_at: string | null
          buyer_email: string
          buyer_id: string
          checkout_session_id: string | null
          claim_token: string
          claimed_at: string | null
          created_at: string
          environment: string
          id: string
          next_reminder_at: string | null
          paid_at: string | null
          payment_intent_id: string | null
          personal_message: string
          premium_ends_at: string | null
          recipient_delivered_at: string | null
          recipient_email: string
          recipient_id: string | null
          recipient_name: string
          reminder_email_sent_number: number | null
          reminder_lease_until: string | null
          reminder_number: number
          reminders_stopped: boolean
          sender_name: string
          status: string
          updated_at: string
          welcome_sent_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "smarty_gifts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      seo_slugify: { Args: { p: string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
