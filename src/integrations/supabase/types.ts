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
      admin_actions: {
        Row: {
          action_type: string
          admin_id: string
          created_at: string | null
          details: Json | null
          id: string
          target_id: string | null
        }
        ComputedFields: never
        Insert: {
          action_type: string
          admin_id: string
          created_at?: string | null
          details?: Json | null
          id?: string
          target_id?: string | null
        }
        Update: {
          action_type?: string
          admin_id?: string
          created_at?: string | null
          details?: Json | null
          id?: string
          target_id?: string | null
        }
        Relationships: []
      }
      admin_logs: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          details: Json | null
          id: string
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      admin_notification_history: {
        Row: {
          body: string
          created_at: string
          currency_code: string | null
          event_type: string
          id: string
          order_id: string | null
          package_name: string | null
          player_id: string | null
          price: number | null
          sent_to_count: number | null
          title: string
          total_admins: number | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          currency_code?: string | null
          event_type: string
          id?: string
          order_id?: string | null
          package_name?: string | null
          player_id?: string | null
          price?: number | null
          sent_to_count?: number | null
          title: string
          total_admins?: number | null
        }
        Update: {
          body?: string
          created_at?: string
          currency_code?: string | null
          event_type?: string
          id?: string
          order_id?: string | null
          package_name?: string | null
          player_id?: string | null
          price?: number | null
          sent_to_count?: number | null
          title?: string
          total_admins?: number | null
        }
        Relationships: []
      }
      admin_section_reads: {
        Row: {
          created_at: string
          id: string
          last_viewed_at: string
          section_key: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_viewed_at?: string
          section_key: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_viewed_at?: string
          section_key?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      analytics: {
        Row: {
          created_at: string | null
          date: string
          id: string
          ip_address: string
          page_views: number | null
          path: string | null
          session_id: string | null
          user_agent: string | null
          user_id: string | null
          visit_time: string
          visitors: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          date?: string
          id?: string
          ip_address: string
          page_views?: number | null
          path?: string | null
          session_id?: string | null
          user_agent?: string | null
          user_id?: string | null
          visit_time?: string
          visitors?: number | null
        }
        Update: {
          created_at?: string | null
          date?: string
          id?: string
          ip_address?: string
          page_views?: number | null
          path?: string | null
          session_id?: string | null
          user_agent?: string | null
          user_id?: string | null
          visit_time?: string
          visitors?: number | null
        }
        Relationships: []
      }
      blogs: {
        Row: {
          author: string | null
          content: string
          country_code: string | null
          created_at: string
          editorial_status: string | null
          excerpt: string | null
          featured_image_url: string | null
          id: string
          language: string | null
          meta_description: string | null
          meta_title: string | null
          published: boolean | null
          slug: string
          sources: Json | null
          tags: string[] | null
          title: string
          updated_at: string
          word_count: number | null
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          content: string
          country_code?: string | null
          created_at?: string
          editorial_status?: string | null
          excerpt?: string | null
          featured_image_url?: string | null
          id?: string
          language?: string | null
          meta_description?: string | null
          meta_title?: string | null
          published?: boolean | null
          slug: string
          sources?: Json | null
          tags?: string[] | null
          title: string
          updated_at?: string
          word_count?: number | null
        }
        Update: {
          author?: string | null
          content?: string
          country_code?: string | null
          created_at?: string
          editorial_status?: string | null
          excerpt?: string | null
          featured_image_url?: string | null
          id?: string
          language?: string | null
          meta_description?: string | null
          meta_title?: string | null
          published?: boolean | null
          slug?: string
          sources?: Json | null
          tags?: string[] | null
          title?: string
          updated_at?: string
          word_count?: number | null
        }
        Relationships: []
      }
      chat_history: {
        Row: {
          created_at: string
          id: string
          messages: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          messages?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          messages?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      content_blocks: {
        Row: {
          block_key: string | null
          content: string | null
          content_key: string
          created_at: string
          data: Json | null
          id: string
          image_url: string | null
          is_active: boolean | null
          page_name: string | null
          sort_order: number | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          block_key?: string | null
          content?: string | null
          content_key: string
          created_at?: string
          data?: Json | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          page_name?: string | null
          sort_order?: number | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          block_key?: string | null
          content?: string | null
          content_key?: string
          created_at?: string
          data?: Json | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          page_name?: string | null
          sort_order?: number | null
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      crypto_payments: {
        Row: {
          actually_paid: number | null
          created_at: string
          expires_at: string | null
          gateway_order_id: string
          gateway_payment_id: string
          id: string
          notes: string | null
          order_id: string
          partial_since: string | null
          pay_address: string | null
          pay_amount: number | null
          pay_currency: string
          payin_extra_id: string | null
          status: string
          updated_at: string
          usd_amount: number
          user_amount: number | null
          user_currency: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actually_paid?: number | null
          created_at?: string
          expires_at?: string | null
          gateway_order_id: string
          gateway_payment_id: string
          id?: string
          notes?: string | null
          order_id: string
          partial_since?: string | null
          pay_address?: string | null
          pay_amount?: number | null
          pay_currency: string
          payin_extra_id?: string | null
          status?: string
          updated_at?: string
          usd_amount: number
          user_amount?: number | null
          user_currency?: string | null
          user_id: string
        }
        Update: {
          actually_paid?: number | null
          created_at?: string
          expires_at?: string | null
          gateway_order_id?: string
          gateway_payment_id?: string
          id?: string
          notes?: string | null
          order_id?: string
          partial_since?: string | null
          pay_address?: string | null
          pay_amount?: number | null
          pay_currency?: string
          payin_extra_id?: string | null
          status?: string
          updated_at?: string
          usd_amount?: number
          user_amount?: number | null
          user_currency?: string | null
          user_id?: string
        }
        Relationships: []
      }
      customer_inquiries: {
        Row: {
          created_at: string
          email: string
          id: string
          is_read: boolean | null
          message: string
          name: string
          status: string | null
          subject: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          is_read?: boolean | null
          message: string
          name: string
          status?: string | null
          subject: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_read?: boolean | null
          message?: string
          name?: string
          status?: string | null
          subject?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      customer_inquiries_archive: {
        Row: {
          archived_at: string | null
          archived_by: string | null
          email: string
          id: string
          is_read: boolean | null
          message: string
          name: string
          original_created_at: string | null
          original_id: string
          original_updated_at: string | null
          status: string | null
          subject: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          archived_by?: string | null
          email: string
          id?: string
          is_read?: boolean | null
          message: string
          name: string
          original_created_at?: string | null
          original_id: string
          original_updated_at?: string | null
          status?: string | null
          subject: string
          user_id?: string | null
        }
        Update: {
          archived_at?: string | null
          archived_by?: string | null
          email?: string
          id?: string
          is_read?: boolean | null
          message?: string
          name?: string
          original_created_at?: string | null
          original_id?: string
          original_updated_at?: string | null
          status?: string | null
          subject?: string
          user_id?: string | null
        }
        Relationships: []
      }
      game_profiles: {
        Row: {
          created_at: string
          game: string
          id: string
          player_id: string
          region: string | null
          server: string | null
          updated_at: string
          user_id: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game: string
          id?: string
          player_id: string
          region?: string | null
          server?: string | null
          updated_at?: string
          user_id: string
          username?: string | null
        }
        Update: {
          created_at?: string
          game?: string
          id?: string
          player_id?: string
          region?: string | null
          server?: string | null
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "game_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inquiry_email_log: {
        Row: {
          body: string | null
          created_at: string | null
          customer_email: string
          id: string
          inquiry_id: string | null
          recipient_email: string | null
          sent_at: string
          sent_by: string | null
          status: string | null
          subject: string | null
          template_type: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string | null
          customer_email: string
          id?: string
          inquiry_id?: string | null
          recipient_email?: string | null
          sent_at?: string
          sent_by?: string | null
          status?: string | null
          subject?: string | null
          template_type?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string | null
          customer_email?: string
          id?: string
          inquiry_id?: string | null
          recipient_email?: string | null
          sent_at?: string
          sent_by?: string | null
          status?: string | null
          subject?: string | null
          template_type?: string | null
        }
        Relationships: []
      }
      live_users: {
        Row: {
          created_at: string
          id: string
          ip_address: string | null
          is_active: boolean | null
          last_seen: string
          path: string
          session_id: string
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          ip_address?: string | null
          is_active?: boolean | null
          last_seen?: string
          path: string
          session_id: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          ip_address?: string | null
          is_active?: boolean | null
          last_seen?: string
          path?: string
          session_id?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          action_url: string | null
          body: string | null
          created_at: string
          data: Json | null
          icon_url: string | null
          id: string
          is_read: boolean | null
          message: string
          read: boolean | null
          sent_at: string
          sent_by: string | null
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          action_url?: string | null
          body?: string | null
          created_at?: string
          data?: Json | null
          icon_url?: string | null
          id?: string
          is_read?: boolean | null
          message: string
          read?: boolean | null
          sent_at?: string
          sent_by?: string | null
          title: string
          type?: string
        }
        Update: {
          action_url?: string | null
          body?: string | null
          created_at?: string
          data?: Json | null
          icon_url?: string | null
          id?: string
          is_read?: boolean | null
          message?: string
          read?: boolean | null
          sent_at?: string
          sent_by?: string | null
          title?: string
          type?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          amount: number
          created_at: string
          currency_code: string | null
          customer_email: string | null
          customer_name: string | null
          email_sent_at: string | null
          exchange_rate: number | null
          gateway_order_id: string | null
          gateway_payment_id: string | null
          id: string
          package_id: string | null
          payment_method: string | null
          payment_return_token_hash: string | null
          payment_screenshot_url: string | null
          pkr_amount: number | null
          player_id: string | null
          price: number
          product_amount: string | null
          product_code: string | null
          product_name: string | null
          product_type: string | null
          refund_reason: string | null
          refund_status: string | null
          server_name: string | null
          status: string
          transaction_id: string | null
          updated_at: string
          user_id: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency_code?: string | null
          customer_email?: string | null
          customer_name?: string | null
          email_sent_at?: string | null
          exchange_rate?: number | null
          gateway_order_id?: string | null
          gateway_payment_id?: string | null
          id?: string
          package_id?: string | null
          payment_method?: string | null
          payment_return_token_hash?: string | null
          payment_screenshot_url?: string | null
          pkr_amount?: number | null
          player_id?: string | null
          price: number
          product_amount?: string | null
          product_code?: string | null
          product_name?: string | null
          product_type?: string | null
          refund_reason?: string | null
          refund_status?: string | null
          server_name?: string | null
          status?: string
          transaction_id?: string | null
          updated_at?: string
          user_id: string
          username?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          currency_code?: string | null
          customer_email?: string | null
          customer_name?: string | null
          email_sent_at?: string | null
          exchange_rate?: number | null
          gateway_order_id?: string | null
          gateway_payment_id?: string | null
          id?: string
          package_id?: string | null
          payment_method?: string | null
          payment_return_token_hash?: string | null
          payment_screenshot_url?: string | null
          pkr_amount?: number | null
          player_id?: string | null
          price?: number
          product_amount?: string | null
          product_code?: string | null
          product_name?: string | null
          product_type?: string | null
          refund_reason?: string | null
          refund_status?: string | null
          server_name?: string | null
          status?: string
          transaction_id?: string | null
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "uc_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      orders_archive: {
        Row: {
          archived_at: string
          archived_reason: string | null
          currency_code: string | null
          customer_email: string | null
          customer_name: string | null
          email_sent_at: string | null
          exchange_rate: number | null
          id: string
          original_created_at: string | null
          original_id: string
          original_updated_at: string | null
          package_id: string | null
          payment_method: string | null
          payment_return_token_hash: string | null
          payment_screenshot_url: string | null
          pkr_amount: number | null
          player_id: string | null
          price: number | null
          product_amount: string | null
          product_code: string | null
          product_name: string | null
          product_type: string | null
          status: string | null
          transaction_id: string | null
          user_id: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string
          archived_reason?: string | null
          currency_code?: string | null
          customer_email?: string | null
          customer_name?: string | null
          email_sent_at?: string | null
          exchange_rate?: number | null
          id?: string
          original_created_at?: string | null
          original_id: string
          original_updated_at?: string | null
          package_id?: string | null
          payment_method?: string | null
          payment_return_token_hash?: string | null
          payment_screenshot_url?: string | null
          pkr_amount?: number | null
          player_id?: string | null
          price?: number | null
          product_amount?: string | null
          product_code?: string | null
          product_name?: string | null
          product_type?: string | null
          status?: string | null
          transaction_id?: string | null
          user_id: string
          username?: string | null
        }
        Update: {
          archived_at?: string
          archived_reason?: string | null
          currency_code?: string | null
          customer_email?: string | null
          customer_name?: string | null
          email_sent_at?: string | null
          exchange_rate?: number | null
          id?: string
          original_created_at?: string | null
          original_id?: string
          original_updated_at?: string | null
          package_id?: string | null
          payment_method?: string | null
          payment_return_token_hash?: string | null
          payment_screenshot_url?: string | null
          pkr_amount?: number | null
          player_id?: string | null
          price?: number | null
          product_amount?: string | null
          product_code?: string | null
          product_name?: string | null
          product_type?: string | null
          status?: string | null
          transaction_id?: string | null
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      page_meta: {
        Row: {
          canonical_url: string | null
          created_at: string | null
          description: string | null
          id: string
          keywords: string | null
          og_image_url: string | null
          page_id: string
          page_name: string | null
          path: string | null
          title: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          canonical_url?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          keywords?: string | null
          og_image_url?: string | null
          page_id: string
          page_name?: string | null
          path?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          canonical_url?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          keywords?: string | null
          og_image_url?: string | null
          page_id?: string
          page_name?: string | null
          path?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      page_views: {
        Row: {
          country_name: string | null
          created_at: string
          device_type: string | null
          id: string
          ip_address: string | null
          path: string
          referrer: string | null
          session_id: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          country_name?: string | null
          created_at?: string
          device_type?: string | null
          id?: string
          ip_address?: string | null
          path: string
          referrer?: string | null
          session_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          country_name?: string | null
          created_at?: string
          device_type?: string | null
          id?: string
          ip_address?: string | null
          path?: string
          referrer?: string | null
          session_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      payment_credentials: {
        Row: {
          account_number: string | null
          account_title: string | null
          created_at: string
          id: string
          instructions: string | null
          is_active: boolean | null
          method: string
          method_key: string | null
          name: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          account_number?: string | null
          account_title?: string | null
          created_at?: string
          id?: string
          instructions?: string | null
          is_active?: boolean | null
          method: string
          method_key?: string | null
          name: string
          updated_at?: string
          value: string
        }
        Update: {
          account_number?: string | null
          account_title?: string | null
          created_at?: string
          id?: string
          instructions?: string | null
          is_active?: boolean | null
          method?: string
          method_key?: string | null
          name?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      payment_method_settings: {
        Row: {
          created_at: string
          description: string | null
          display_name: string
          enabled: boolean
          id: string
          method_key: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          display_name: string
          enabled?: boolean
          id?: string
          method_key: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_name?: string
          enabled?: boolean
          id?: string
          method_key?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          auth_attempts: number | null
          avatar_imported: boolean | null
          avatar_url: string | null
          blocked_at: string | null
          created_at: string
          email: string | null
          email_verified: boolean | null
          facebook_id: string | null
          full_name: string | null
          id: string
          last_sign_in: string | null
          locked_until: string | null
          phone: string | null
          provider: string | null
          status: string | null
          total_orders: number | null
          total_spent: number | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          auth_attempts?: number | null
          avatar_imported?: boolean | null
          avatar_url?: string | null
          blocked_at?: string | null
          created_at?: string
          email?: string | null
          email_verified?: boolean | null
          facebook_id?: string | null
          full_name?: string | null
          id?: string
          last_sign_in?: string | null
          locked_until?: string | null
          phone?: string | null
          provider?: string | null
          status?: string | null
          total_orders?: number | null
          total_spent?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          auth_attempts?: number | null
          avatar_imported?: boolean | null
          avatar_url?: string | null
          blocked_at?: string | null
          created_at?: string
          email?: string | null
          email_verified?: boolean | null
          facebook_id?: string | null
          full_name?: string | null
          id?: string
          last_sign_in?: string | null
          locked_until?: string | null
          phone?: string | null
          provider?: string | null
          status?: string | null
          total_orders?: number | null
          total_spent?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      pubg_account_credentials: {
        Row: {
          account_id: string
          created_at: string
          email: string | null
          id: string
          login_email: string | null
          login_password: string | null
          password: string | null
          recovery_info: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          email?: string | null
          id?: string
          login_email?: string | null
          login_password?: string | null
          password?: string | null
          recovery_info?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          created_at?: string
          email?: string | null
          id?: string
          login_email?: string | null
          login_password?: string | null
          password?: string | null
          recovery_info?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pubg_account_credentials_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "pubg_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pubg_account_credentials_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "pubg_accounts_public"
            referencedColumns: ["id"]
          },
        ]
      }
      pubg_account_orders: {
        Row: {
          account_id: string | null
          amount: number
          buyer_email: string | null
          created_at: string
          id: string
          payment_method: string | null
          status: string
          transaction_id: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          amount: number
          buyer_email?: string | null
          created_at?: string
          id?: string
          payment_method?: string | null
          status?: string
          transaction_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          account_id?: string | null
          amount?: number
          buyer_email?: string | null
          created_at?: string
          id?: string
          payment_method?: string | null
          status?: string
          transaction_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pubg_account_orders_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "pubg_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pubg_account_orders_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "pubg_accounts_public"
            referencedColumns: ["id"]
          },
        ]
      }
      pubg_accounts: {
        Row: {
          created_at: string
          description: string | null
          discount: number | null
          id: string
          is_active: boolean | null
          price: number
          status: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          video_duration: number | null
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          discount?: number | null
          id?: string
          is_active?: boolean | null
          price: number
          status?: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          video_duration?: number | null
          video_url?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          discount?: number | null
          id?: string
          is_active?: boolean | null
          price?: number
          status?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          video_duration?: number | null
          video_url?: string | null
        }
        Relationships: []
      }
      pubg_uc_page_content: {
        Row: {
          characters_image_url: string | null
          content_key: string
          created_at: string | null
          data: Json | null
          desktop_banner_url: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          mobile_banner_url: string | null
          page_name: string
          subtitle: string | null
          title: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          characters_image_url?: string | null
          content_key: string
          created_at?: string | null
          data?: Json | null
          desktop_banner_url?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          mobile_banner_url?: string | null
          page_name: string
          subtitle?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          characters_image_url?: string | null
          content_key?: string
          created_at?: string | null
          data?: Json | null
          desktop_banner_url?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          mobile_banner_url?: string | null
          page_name?: string
          subtitle?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string | null
          endpoint: string
          id: string
          is_active: boolean | null
          p256dh: string
          updated_at: string | null
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string | null
          endpoint: string
          id?: string
          is_active?: boolean | null
          p256dh: string
          updated_at?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string | null
          endpoint?: string
          id?: string
          is_active?: boolean | null
          p256dh?: string
          updated_at?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      redeem_codes: {
        Row: {
          code: string | null
          created_at: string
          id: string
          notes: string | null
          order_id: string | null
          player_id: string
          redeem_code: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          used_at: string | null
          user_id: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          order_id?: string | null
          player_id: string
          redeem_code: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          used_at?: string | null
          user_id?: string | null
          username?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          order_id?: string | null
          player_id?: string
          redeem_code?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          used_at?: string | null
          user_id?: string | null
          username?: string | null
        }
        Relationships: []
      }
      redeem_codes_archive: {
        Row: {
          archived_at: string
          archived_by: string | null
          created_at: string
          id: string
          notes: string | null
          original_id: string
          player_id: string
          redeem_code: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string
          archived_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          original_id: string
          player_id: string
          redeem_code: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          username?: string | null
        }
        Update: {
          archived_at?: string
          archived_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          original_id?: string
          player_id?: string
          redeem_code?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      saved_cards: {
        Row: {
          card_brand: string | null
          card_holder: string | null
          card_last_four: string
          card_type: string
          cardholder_name: string
          created_at: string
          expiry_month: string
          expiry_year: string
          id: string
          is_default: boolean | null
          last_four: string | null
          token: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          card_brand?: string | null
          card_holder?: string | null
          card_last_four: string
          card_type?: string
          cardholder_name: string
          created_at?: string
          expiry_month: string
          expiry_year: string
          id?: string
          is_default?: boolean | null
          last_four?: string | null
          token?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          card_brand?: string | null
          card_holder?: string | null
          card_last_four?: string
          card_type?: string
          cardholder_name?: string
          created_at?: string
          expiry_month?: string
          expiry_year?: string
          id?: string
          is_default?: boolean | null
          last_four?: string | null
          token?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      shop_products: {
        Row: {
          badge: string | null
          badge_color: string | null
          category: string
          created_at: string
          discount: string | null
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          original_price: number | null
          price: number
          price_prefix: string | null
          short_title: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          badge?: string | null
          badge_color?: string | null
          category?: string
          created_at?: string
          discount?: string | null
          id: string
          image_url?: string | null
          is_active?: boolean
          name: string
          original_price?: number | null
          price?: number
          price_prefix?: string | null
          short_title: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          badge?: string | null
          badge_color?: string | null
          category?: string
          created_at?: string
          discount?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          original_price?: number | null
          price?: number
          price_prefix?: string | null
          short_title?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      site_assets: {
        Row: {
          asset_key: string
          created_at: string
          file_name: string | null
          file_url: string | null
          id: string
          is_active: boolean | null
          mime_type: string | null
          name: string | null
          size: number | null
          type: string | null
          updated_at: string
          updated_by: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          asset_key: string
          created_at?: string
          file_name?: string | null
          file_url?: string | null
          id?: string
          is_active?: boolean | null
          mime_type?: string | null
          name?: string | null
          size?: number | null
          type?: string | null
          updated_at?: string
          updated_by?: string | null
          url: string
        }
        Update: {
          asset_key?: string
          created_at?: string
          file_name?: string | null
          file_url?: string | null
          id?: string
          is_active?: boolean | null
          mime_type?: string | null
          name?: string | null
          size?: number | null
          type?: string | null
          updated_at?: string
          updated_by?: string | null
          url?: string
        }
        Relationships: []
      }
      site_banners: {
        Row: {
          banner_key: string
          created_at: string
          description: string | null
          desktop_image_url: string | null
          device_type: string
          display_order: number | null
          id: string
          image_url: string
          is_active: boolean
          light_color: string | null
          light_enabled: boolean | null
          light_intensity: number | null
          light_spread: number | null
          link_url: string | null
          mobile_image_url: string | null
          page_name: string
          position_x: number | null
          position_y: number | null
          sort_order: number | null
          subtitle: string | null
          title: string
          updated_at: string
          zoom_level: number | null
        }
        ComputedFields: never
        Insert: {
          banner_key: string
          created_at?: string
          description?: string | null
          desktop_image_url?: string | null
          device_type: string
          display_order?: number | null
          id?: string
          image_url: string
          is_active?: boolean
          light_color?: string | null
          light_enabled?: boolean | null
          light_intensity?: number | null
          light_spread?: number | null
          link_url?: string | null
          mobile_image_url?: string | null
          page_name: string
          position_x?: number | null
          position_y?: number | null
          sort_order?: number | null
          subtitle?: string | null
          title: string
          updated_at?: string
          zoom_level?: number | null
        }
        Update: {
          banner_key?: string
          created_at?: string
          description?: string | null
          desktop_image_url?: string | null
          device_type?: string
          display_order?: number | null
          id?: string
          image_url?: string
          is_active?: boolean
          light_color?: string | null
          light_enabled?: boolean | null
          light_intensity?: number | null
          light_spread?: number | null
          link_url?: string | null
          mobile_image_url?: string | null
          page_name?: string
          position_x?: number | null
          position_y?: number | null
          sort_order?: number | null
          subtitle?: string | null
          title?: string
          updated_at?: string
          zoom_level?: number | null
        }
        Relationships: []
      }
      uc_packages: {
        Row: {
          active: boolean
          amount: number | null
          created_at: string
          currency_code: string | null
          discount_percentage: number | null
          id: string
          is_active: boolean | null
          name: string
          popular: boolean | null
          price: number
          product_type: string | null
          sort_order: number | null
          uc_amount: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          amount?: number | null
          created_at?: string
          currency_code?: string | null
          discount_percentage?: number | null
          id?: string
          is_active?: boolean | null
          name: string
          popular?: boolean | null
          price: number
          product_type?: string | null
          sort_order?: number | null
          uc_amount?: number | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          amount?: number | null
          created_at?: string
          currency_code?: string | null
          discount_percentage?: number | null
          id?: string
          is_active?: boolean | null
          name?: string
          popular?: boolean | null
          price?: number
          product_type?: string | null
          sort_order?: number | null
          uc_amount?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      user_notifications: {
        Row: {
          body: string | null
          created_at: string
          data: Json | null
          delivered: boolean
          delivered_at: string | null
          id: string
          is_read: boolean | null
          message: string | null
          notification_id: string
          read: boolean
          read_at: string | null
          title: string | null
          type: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          data?: Json | null
          delivered?: boolean
          delivered_at?: string | null
          id?: string
          is_read?: boolean | null
          message?: string | null
          notification_id: string
          read?: boolean
          read_at?: string | null
          title?: string | null
          type?: string | null
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          data?: Json | null
          delivered?: boolean
          delivered_at?: string | null
          id?: string
          is_read?: boolean | null
          message?: string | null
          notification_id?: string
          read?: boolean
          read_at?: string | null
          title?: string | null
          type?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_notifications_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
        ]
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
      whatsapp_conversations: {
        Row: {
          contact_name: string | null
          created_at: string
          id: string
          is_active: boolean | null
          last_message_at: string | null
          phone_number: string
          profile_pic_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_name?: string | null
          created_at?: string
          id?: string
          is_active?: boolean | null
          last_message_at?: string | null
          phone_number: string
          profile_pic_url?: string | null
          updated_at?: string
        }
        Update: {
          contact_name?: string | null
          created_at?: string
          id?: string
          is_active?: boolean | null
          last_message_at?: string | null
          phone_number?: string
          profile_pic_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      whatsapp_messages: {
        Row: {
          conversation_id: string
          created_at: string
          id: string
          is_outgoing: boolean
          media_url: string | null
          message_id: string | null
          message_text: string | null
          message_type: string | null
          phone_number: string
          status: string | null
          timestamp: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          id?: string
          is_outgoing?: boolean
          media_url?: string | null
          message_id?: string | null
          message_text?: string | null
          message_type?: string | null
          phone_number: string
          status?: string | null
          timestamp?: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          id?: string
          is_outgoing?: boolean
          media_url?: string | null
          message_id?: string | null
          message_text?: string | null
          message_type?: string | null
          phone_number?: string
          status?: string | null
          timestamp?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      pubg_accounts_public: {
        Row: {
          created_at: string | null
          description: string | null
          discount: number | null
          id: string | null
          price: number | null
          status: string | null
          thumbnail_url: string | null
          title: string | null
          updated_at: string | null
          video_duration: number | null
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          discount?: number | null
          id?: string | null
          price?: number | null
          status?: string | null
          thumbnail_url?: string | null
          title?: string | null
          updated_at?: string | null
          video_duration?: number | null
          video_url?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          discount?: number | null
          id?: string | null
          price?: number | null
          status?: string | null
          thumbnail_url?: string | null
          title?: string | null
          updated_at?: string | null
          video_duration?: number | null
          video_url?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      assign_default_role: { Args: { p_user_id: string }; Returns: undefined }
      auto_update_cancelled_to_refund_review: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      check_auth_rate_limit: { Args: { p_email: string }; Returns: boolean }
      cleanup_live_users: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      delete_old_pending_failed_orders: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      get_available_accounts: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          description: string
          discount: number
          id: string
          price: number
          status: string
          thumbnail_url: string
          title: string
          updated_at: string
          video_duration: number
          video_url: string
        }[]
      }
      get_page_views_analytics: {
        Args: { days_back?: number }
        Returns: {
          top_pages: Json
          total_views: number
          unique_visitors: number
        }[]
      }
      get_purchased_account_credentials: {
        Args: { p_account_id: string }
        Returns: {
          login_email: string
          login_password: string
          recovery_info: string
        }[]
      }
      grant_role_by_email: {
        Args: {
          target_role: Database["public"]["Enums"]["app_role"]
          user_email: string
        }
        Returns: Json
      }
      has_role:
        | {
            Args: {
              _role: Database["public"]["Enums"]["app_role"]
              _user_id: string
            }
            Returns: boolean
          }
        | { Args: { _role: string; _user_id: string }; Returns: boolean }
      increment_auth_attempts: { Args: { p_email: string }; Returns: undefined }
      list_admins: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          since: string
          user_id: string
        }[]
      }
      list_users_with_admin: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          is_admin: boolean
          user_id: string
        }[]
      }
      list_users_with_admin_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          is_admin: boolean
          user_id: string
        }[]
      }
      log_admin_action:
        | {
            Args: {
              p_action: string
              p_details?: Json
              p_target_id?: string
              p_target_type?: string
            }
            Returns: undefined
          }
        | {
            Args: {
              p_action_type: string
              p_admin_id: string
              p_details?: Json
              p_target_id?: string
            }
            Returns: undefined
          }
      normalize_redeem_code: { Args: { _code: string }; Returns: string }
      reset_auth_attempts:
        | { Args: { p_user_id: string }; Returns: undefined }
        | { Args: { user_id: string }; Returns: undefined }
      revoke_role_by_email: {
        Args: {
          target_role: Database["public"]["Enums"]["app_role"]
          user_email: string
        }
        Returns: Json
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      submit_invalid_redeem_code: {
        Args: { p_player_id: string; p_redeem_code: string; p_username: string }
        Returns: Json
      }
      submit_redeem_code: {
        Args: { p_player_id: string; p_redeem_code: string; p_username: string }
        Returns: Json
      }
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
