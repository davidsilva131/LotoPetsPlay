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
    PostgrestVersion: "13.0.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      archive_batches: {
        Row: {
          bets_archived: number | null
          completed_at: string | null
          created_by: string | null
          date_range_end: string | null
          date_range_start: string | null
          error_message: string | null
          id: string
          rounds_archived: number | null
          started_at: string | null
          status: string | null
          transactions_archived: number | null
        }
        Insert: {
          bets_archived?: number | null
          completed_at?: string | null
          created_by?: string | null
          date_range_end?: string | null
          date_range_start?: string | null
          error_message?: string | null
          id?: string
          rounds_archived?: number | null
          started_at?: string | null
          status?: string | null
          transactions_archived?: number | null
        }
        Update: {
          bets_archived?: number | null
          completed_at?: string | null
          created_by?: string | null
          date_range_end?: string | null
          date_range_start?: string | null
          error_message?: string | null
          id?: string
          rounds_archived?: number | null
          started_at?: string | null
          status?: string | null
          transactions_archived?: number | null
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          actor_role: Database["public"]["Enums"]["staff_role"] | null
          actor_type: Database["public"]["Enums"]["actor_type"]
          after: Json | null
          before: Json | null
          chain_id: number
          created_at: string
          hash: string
          id: number
          ip: unknown
          location_id: string | null
          prev_hash: string | null
          seq: number
          shift_id: string | null
          target_id: string | null
          target_type: string
          user_agent: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          actor_role?: Database["public"]["Enums"]["staff_role"] | null
          actor_type?: Database["public"]["Enums"]["actor_type"]
          after?: Json | null
          before?: Json | null
          chain_id?: number
          created_at?: string
          hash: string
          id?: number
          ip?: unknown
          location_id?: string | null
          prev_hash?: string | null
          seq: number
          shift_id?: string | null
          target_id?: string | null
          target_type: string
          user_agent?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_role?: Database["public"]["Enums"]["staff_role"] | null
          actor_type?: Database["public"]["Enums"]["actor_type"]
          after?: Json | null
          before?: Json | null
          chain_id?: number
          created_at?: string
          hash?: string
          id?: number
          ip?: unknown
          location_id?: string | null
          prev_hash?: string | null
          seq?: number
          shift_id?: string | null
          target_id?: string | null
          target_type?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "shifts"
            referencedColumns: ["id"]
          },
        ]
      }
      auth_logs: {
        Row: {
          created_at: string | null
          email: string | null
          error_message: string | null
          event_type: string
          id: string
          ip_address: string | null
          metadata: Json | null
          success: boolean | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          error_message?: string | null
          event_type: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          success?: boolean | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          error_message?: string | null
          event_type?: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          success?: boolean | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      balance_transactions: {
        Row: {
          amount: number
          created_at: string | null
          description: string | null
          id: string
          new_balance: number
          previous_balance: number
          reference_id: string | null
          transaction_type: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string | null
          description?: string | null
          id?: string
          new_balance: number
          previous_balance: number
          reference_id?: string | null
          transaction_type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          description?: string | null
          id?: string
          new_balance?: number
          previous_balance?: number
          reference_id?: string | null
          transaction_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "balance_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      balance_transactions_archive: {
        Row: {
          amount: number
          archive_batch_id: string
          archived_at: string | null
          created_at: string
          description: string | null
          id: string
          new_balance: number
          previous_balance: number
          reference_id: string | null
          transaction_type: string
          user_email: string | null
          user_id: string
        }
        Insert: {
          amount: number
          archive_batch_id: string
          archived_at?: string | null
          created_at: string
          description?: string | null
          id: string
          new_balance: number
          previous_balance: number
          reference_id?: string | null
          transaction_type: string
          user_email?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          archive_batch_id?: string
          archived_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          new_balance?: number
          previous_balance?: number
          reference_id?: string | null
          transaction_type?: string
          user_email?: string | null
          user_id?: string
        }
        Relationships: []
      }
      bets: {
        Row: {
          animal_name: string
          animal_number: string
          bet_amount: number
          created_at: string | null
          currency: string | null
          id: string
          is_winner: boolean | null
          location_id: string | null
          origin: Database["public"]["Enums"]["bet_origin"]
          payout_amount: number | null
          placed_by_staff_id: string | null
          placed_for_user_id: string | null
          potential_win: number
          round_id: string
          shift_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          animal_name: string
          animal_number: string
          bet_amount: number
          created_at?: string | null
          currency?: string | null
          id?: string
          is_winner?: boolean | null
          location_id?: string | null
          origin?: Database["public"]["Enums"]["bet_origin"]
          payout_amount?: number | null
          placed_by_staff_id?: string | null
          placed_for_user_id?: string | null
          potential_win: number
          round_id: string
          shift_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          animal_name?: string
          animal_number?: string
          bet_amount?: number
          created_at?: string | null
          currency?: string | null
          id?: string
          is_winner?: boolean | null
          location_id?: string | null
          origin?: Database["public"]["Enums"]["bet_origin"]
          payout_amount?: number | null
          placed_by_staff_id?: string | null
          placed_for_user_id?: string | null
          potential_win?: number
          round_id?: string
          shift_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bets_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bets_placed_by_staff_id_fkey"
            columns: ["placed_by_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bets_placed_for_user_id_fkey"
            columns: ["placed_for_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bets_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "game_rounds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bets_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "shifts"
            referencedColumns: ["id"]
          },
        ]
      }
      bets_archive: {
        Row: {
          animal_name: string
          animal_number: string
          archive_batch_id: string
          archived_at: string | null
          bet_amount: number
          created_at: string
          id: string
          is_winner: boolean | null
          payout_amount: number | null
          potential_win: number
          round_id: string
          round_number: number | null
          updated_at: string | null
          user_email: string | null
          user_id: string
          winning_number: string | null
        }
        Insert: {
          animal_name: string
          animal_number: string
          archive_batch_id: string
          archived_at?: string | null
          bet_amount: number
          created_at: string
          id: string
          is_winner?: boolean | null
          payout_amount?: number | null
          potential_win: number
          round_id: string
          round_number?: number | null
          updated_at?: string | null
          user_email?: string | null
          user_id: string
          winning_number?: string | null
        }
        Update: {
          animal_name?: string
          animal_number?: string
          archive_batch_id?: string
          archived_at?: string | null
          bet_amount?: number
          created_at?: string
          id?: string
          is_winner?: boolean | null
          payout_amount?: number | null
          potential_win?: number
          round_id?: string
          round_number?: number | null
          updated_at?: string | null
          user_email?: string | null
          user_id?: string
          winning_number?: string | null
        }
        Relationships: []
      }
      cash_movements: {
        Row: {
          amount: number
          balance_after: number | null
          balance_before: number | null
          created_at: string
          currency: string
          id: string
          location_id: string
          reason: string | null
          related_bet_id: string | null
          shift_id: string
          staff_id: string
          type: Database["public"]["Enums"]["cash_movement_type"]
          user_id: string | null
        }
        Insert: {
          amount: number
          balance_after?: number | null
          balance_before?: number | null
          created_at?: string
          currency?: string
          id?: string
          location_id: string
          reason?: string | null
          related_bet_id?: string | null
          shift_id: string
          staff_id: string
          type: Database["public"]["Enums"]["cash_movement_type"]
          user_id?: string | null
        }
        Update: {
          amount?: number
          balance_after?: number | null
          balance_before?: number | null
          created_at?: string
          currency?: string
          id?: string
          location_id?: string
          reason?: string | null
          related_bet_id?: string | null
          shift_id?: string
          staff_id?: string
          type?: Database["public"]["Enums"]["cash_movement_type"]
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cash_movements_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_movements_related_bet_id_fkey"
            columns: ["related_bet_id"]
            isOneToOne: false
            referencedRelation: "bets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_movements_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "shifts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_movements_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_movements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_game_stats: {
        Row: {
          avg_bets_per_round: number | null
          created_at: string | null
          date: string
          highest_payout: number | null
          total_bets_amount: number | null
          total_bets_count: number | null
          total_house_profit: number | null
          total_payouts: number | null
          total_rounds: number | null
          unique_players: number | null
          updated_at: string | null
        }
        Insert: {
          avg_bets_per_round?: number | null
          created_at?: string | null
          date: string
          highest_payout?: number | null
          total_bets_amount?: number | null
          total_bets_count?: number | null
          total_house_profit?: number | null
          total_payouts?: number | null
          total_rounds?: number | null
          unique_players?: number | null
          updated_at?: string | null
        }
        Update: {
          avg_bets_per_round?: number | null
          created_at?: string | null
          date?: string
          highest_payout?: number | null
          total_bets_amount?: number | null
          total_bets_count?: number | null
          total_house_profit?: number | null
          total_payouts?: number | null
          total_rounds?: number | null
          unique_players?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      dogblete_pool_transactions: {
        Row: {
          amount_usd: number
          amount_ves: number
          bet_id: string
          created_at: string
          exchange_rate: number | null
          id: string
          pool_id: string
        }
        Insert: {
          amount_usd?: number
          amount_ves?: number
          bet_id: string
          created_at?: string
          exchange_rate?: number | null
          id?: string
          pool_id: string
        }
        Update: {
          amount_usd?: number
          amount_ves?: number
          bet_id?: string
          created_at?: string
          exchange_rate?: number | null
          id?: string
          pool_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dogblete_pool_transactions_bet_id_fkey"
            columns: ["bet_id"]
            isOneToOne: false
            referencedRelation: "bets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dogblete_pool_transactions_pool_id_fkey"
            columns: ["pool_id"]
            isOneToOne: false
            referencedRelation: "dogblete_pools"
            referencedColumns: ["id"]
          },
        ]
      }
      dogblete_pools: {
        Row: {
          created_at: string
          id: string
          last_dogblete_round_id: string | null
          last_reset_at: string
          last_reset_reason: string | null
          pool_usd: number
          pool_ves: number
          status: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          last_dogblete_round_id?: string | null
          last_reset_at?: string
          last_reset_reason?: string | null
          pool_usd?: number
          pool_ves?: number
          status?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          last_dogblete_round_id?: string | null
          last_reset_at?: string
          last_reset_reason?: string | null
          pool_usd?: number
          pool_ves?: number
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dogblete_pools_last_dogblete_round_id_fkey"
            columns: ["last_dogblete_round_id"]
            isOneToOne: false
            referencedRelation: "game_rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      dogblete_winners: {
        Row: {
          bet_amount: number
          created_at: string
          currency: string
          id: string
          normal_payout: number
          pool_id: string
          pool_share_amount: number
          pool_share_currency: string
          round_id: string
          total_payout: number
          user_id: string
        }
        Insert: {
          bet_amount: number
          created_at?: string
          currency: string
          id?: string
          normal_payout: number
          pool_id: string
          pool_share_amount: number
          pool_share_currency: string
          round_id: string
          total_payout: number
          user_id: string
        }
        Update: {
          bet_amount?: number
          created_at?: string
          currency?: string
          id?: string
          normal_payout?: number
          pool_id?: string
          pool_share_amount?: number
          pool_share_currency?: string
          round_id?: string
          total_payout?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dogblete_winners_pool_id_fkey"
            columns: ["pool_id"]
            isOneToOne: false
            referencedRelation: "dogblete_pools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dogblete_winners_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "game_rounds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dogblete_winners_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      exchange_rates: {
        Row: {
          created_at: string
          fetched_at: string
          id: string
          rate_usd_to_ves: number
          source: string
        }
        Insert: {
          created_at?: string
          fetched_at?: string
          id?: string
          rate_usd_to_ves: number
          source?: string
        }
        Update: {
          created_at?: string
          fetched_at?: string
          id?: string
          rate_usd_to_ves?: number
          source?: string
        }
        Relationships: []
      }
      game_rounds: {
        Row: {
          created_at: string | null
          end_time: string | null
          house_profit: number | null
          id: string
          round_number: number
          start_time: string
          status: string | null
          total_bets_amount: number | null
          total_payouts: number | null
          updated_at: string | null
          winning_animal: string | null
          winning_number: string | null
        }
        Insert: {
          created_at?: string | null
          end_time?: string | null
          house_profit?: number | null
          id?: string
          round_number?: number
          start_time?: string
          status?: string | null
          total_bets_amount?: number | null
          total_payouts?: number | null
          updated_at?: string | null
          winning_animal?: string | null
          winning_number?: string | null
        }
        Update: {
          created_at?: string | null
          end_time?: string | null
          house_profit?: number | null
          id?: string
          round_number?: number
          start_time?: string
          status?: string | null
          total_bets_amount?: number | null
          total_payouts?: number | null
          updated_at?: string | null
          winning_animal?: string | null
          winning_number?: string | null
        }
        Relationships: []
      }
      game_rounds_archive: {
        Row: {
          archive_batch_id: string
          archived_at: string | null
          created_at: string
          end_time: string
          house_profit: number | null
          id: string
          original_bets_count: number | null
          original_winners_count: number | null
          round_number: number
          start_time: string
          status: string
          total_bets_amount: number | null
          total_payouts: number | null
          updated_at: string | null
          winning_animal: string | null
          winning_number: string | null
        }
        Insert: {
          archive_batch_id: string
          archived_at?: string | null
          created_at: string
          end_time: string
          house_profit?: number | null
          id: string
          original_bets_count?: number | null
          original_winners_count?: number | null
          round_number: number
          start_time: string
          status: string
          total_bets_amount?: number | null
          total_payouts?: number | null
          updated_at?: string | null
          winning_animal?: string | null
          winning_number?: string | null
        }
        Update: {
          archive_batch_id?: string
          archived_at?: string | null
          created_at?: string
          end_time?: string
          house_profit?: number | null
          id?: string
          original_bets_count?: number | null
          original_winners_count?: number | null
          round_number?: number
          start_time?: string
          status?: string
          total_bets_amount?: number | null
          total_payouts?: number | null
          updated_at?: string | null
          winning_animal?: string | null
          winning_number?: string | null
        }
        Relationships: []
      }
      game_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string | null
          value: number
        }
        Insert: {
          description?: string | null
          key: string
          updated_at?: string | null
          value: number
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string | null
          value?: number
        }
        Relationships: []
      }
      locations: {
        Row: {
          allowed_ips: string[]
          cash_tolerance: number
          code: string | null
          created_at: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        Insert: {
          allowed_ips?: string[]
          cash_tolerance?: number
          code?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          allowed_ips?: string[]
          cash_tolerance?: number
          code?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      payu_payments: {
        Row: {
          amount_usd: number
          created_at: string
          currency: string
          id: string
          payu_order_id: string | null
          reference_code: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount_usd: number
          created_at?: string
          currency?: string
          id?: string
          payu_order_id?: string | null
          reference_code: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_usd?: number
          created_at?: string
          currency?: string
          id?: string
          payu_order_id?: string | null
          reference_code?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          balance: number
          balance_ves: number | null
          created_at: string | null
          document_number: string | null
          document_type: string | null
          email: string
          first_name: string | null
          id: string
          is_adult: boolean | null
          is_online: boolean | null
          last_name: string | null
          phone_number: string | null
          role: string
          updated_at: string | null
          username: string | null
        }
        Insert: {
          avatar_url?: string | null
          balance?: number
          balance_ves?: number | null
          created_at?: string | null
          document_number?: string | null
          document_type?: string | null
          email: string
          first_name?: string | null
          id: string
          is_adult?: boolean | null
          is_online?: boolean | null
          last_name?: string | null
          phone_number?: string | null
          role?: string
          updated_at?: string | null
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          balance?: number
          balance_ves?: number | null
          created_at?: string | null
          document_number?: string | null
          document_type?: string | null
          email?: string
          first_name?: string | null
          id?: string
          is_adult?: boolean | null
          is_online?: boolean | null
          last_name?: string | null
          phone_number?: string | null
          role?: string
          updated_at?: string | null
          username?: string | null
        }
        Relationships: []
      }
      round_bet_stats: {
        Row: {
          animal_number: string
          bet_count: number | null
          id: string
          round_id: string
          total_bets: number | null
          updated_at: string | null
        }
        Insert: {
          animal_number: string
          bet_count?: number | null
          id?: string
          round_id: string
          total_bets?: number | null
          updated_at?: string | null
        }
        Update: {
          animal_number?: string
          bet_count?: number | null
          id?: string
          round_id?: string
          total_bets?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "round_bet_stats_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "game_rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      shifts: {
        Row: {
          closed_at: string | null
          closed_by: string | null
          closing_float: number | null
          created_at: string
          expected_cash: number | null
          id: string
          location_id: string
          notes: string | null
          opened_at: string
          opening_float: number
          staff_id: string
          status: Database["public"]["Enums"]["shift_status"]
          updated_at: string
          variance: number | null
          variance_review_pending: boolean
        }
        Insert: {
          closed_at?: string | null
          closed_by?: string | null
          closing_float?: number | null
          created_at?: string
          expected_cash?: number | null
          id?: string
          location_id: string
          notes?: string | null
          opened_at?: string
          opening_float?: number
          staff_id: string
          status?: Database["public"]["Enums"]["shift_status"]
          updated_at?: string
          variance?: number | null
          variance_review_pending?: boolean
        }
        Update: {
          closed_at?: string | null
          closed_by?: string | null
          closing_float?: number | null
          created_at?: string
          expected_cash?: number | null
          id?: string
          location_id?: string
          notes?: string | null
          opened_at?: string
          opening_float?: number
          staff_id?: string
          status?: Database["public"]["Enums"]["shift_status"]
          updated_at?: string
          variance?: number | null
          variance_review_pending?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "shifts_closed_by_fkey"
            columns: ["closed_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shifts_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shifts_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          created_at: string
          created_by: string | null
          email: string
          first_name: string
          id: string
          is_active: boolean
          last_name: string
          location_id: string | null
          mfa_backup_codes: Json | null
          mfa_enrolled_at: string | null
          mfa_secret: string | null
          phone_number: string | null
          role: Database["public"]["Enums"]["staff_role"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          email: string
          first_name: string
          id: string
          is_active?: boolean
          last_name: string
          location_id?: string | null
          mfa_backup_codes?: Json | null
          mfa_enrolled_at?: string | null
          mfa_secret?: string | null
          phone_number?: string | null
          role: Database["public"]["Enums"]["staff_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email?: string
          first_name?: string
          id?: string
          is_active?: boolean
          last_name?: string
          location_id?: string | null
          mfa_backup_codes?: Json | null
          mfa_enrolled_at?: string | null
          mfa_secret?: string | null
          phone_number?: string | null
          role?: Database["public"]["Enums"]["staff_role"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_credentials: {
        Row: {
          created_at: string
          failed_attempts: number
          id: string
          last_changed_at: string
          locked_until: string | null
          password_hash: string
          requires_reset: boolean
          staff_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          failed_attempts?: number
          id?: string
          last_changed_at?: string
          locked_until?: string | null
          password_hash: string
          requires_reset?: boolean
          staff_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          failed_attempts?: number
          id?: string
          last_changed_at?: string
          locked_until?: string | null
          password_hash?: string
          requires_reset?: boolean
          staff_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_credentials_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: true
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_devices: {
        Row: {
          device_label: string | null
          device_token: string
          enrolled_at: string
          id: string
          last_seen_at: string | null
          last_seen_ip: unknown
          revoked_at: string | null
          staff_id: string
        }
        Insert: {
          device_label?: string | null
          device_token: string
          enrolled_at?: string
          id?: string
          last_seen_at?: string | null
          last_seen_ip?: unknown
          revoked_at?: string | null
          staff_id: string
        }
        Update: {
          device_label?: string | null
          device_token?: string
          enrolled_at?: string
          id?: string
          last_seen_at?: string | null
          last_seen_ip?: unknown
          revoked_at?: string | null
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_devices_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_password_history: {
        Row: {
          created_at: string
          id: string
          password_hash: string
          staff_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          password_hash: string
          staff_id: string
        }
        Update: {
          created_at?: string
          id?: string
          password_hash?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_password_history_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_sessions: {
        Row: {
          created_at: string
          device_id: string | null
          expires_at: string
          id: string
          ip_address: unknown
          last_activity_at: string
          refresh_token: string
          revoked_at: string | null
          rotated_from: string | null
          staff_id: string
          user_agent: string | null
        }
        Insert: {
          created_at?: string
          device_id?: string | null
          expires_at: string
          id?: string
          ip_address?: unknown
          last_activity_at?: string
          refresh_token?: string
          revoked_at?: string | null
          rotated_from?: string | null
          staff_id: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          device_id?: string | null
          expires_at?: string
          id?: string
          ip_address?: unknown
          last_activity_at?: string
          refresh_token?: string
          revoked_at?: string | null
          rotated_from?: string | null
          staff_id?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_sessions_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "staff_devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_sessions_rotated_from_fkey"
            columns: ["rotated_from"]
            isOneToOne: false
            referencedRelation: "staff_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_sessions_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_deliveries: {
        Row: {
          attempted_at: string
          bet_id: string
          channel_attempted: string
          delivery_status: string
          error_message: string | null
          id: string
          resolved_at: string | null
          retried_by_staff_id: string | null
          retry_count: number
        }
        Insert: {
          attempted_at?: string
          bet_id: string
          channel_attempted: string
          delivery_status: string
          error_message?: string | null
          id?: string
          resolved_at?: string | null
          retried_by_staff_id?: string | null
          retry_count?: number
        }
        Update: {
          attempted_at?: string
          bet_id?: string
          channel_attempted?: string
          delivery_status?: string
          error_message?: string | null
          id?: string
          resolved_at?: string | null
          retried_by_staff_id?: string | null
          retry_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "ticket_deliveries_bet_id_fkey"
            columns: ["bet_id"]
            isOneToOne: false
            referencedRelation: "bets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_deliveries_retried_by_staff_id_fkey"
            columns: ["retried_by_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      winners: {
        Row: {
          animal_name: string
          animal_number: string
          bet_amount: number
          bet_id: string
          created_at: string | null
          id: string
          multiplier: number
          round_id: string
          user_id: string
          win_amount: number
        }
        Insert: {
          animal_name: string
          animal_number: string
          bet_amount: number
          bet_id: string
          created_at?: string | null
          id?: string
          multiplier: number
          round_id: string
          user_id: string
          win_amount: number
        }
        Update: {
          animal_name?: string
          animal_number?: string
          bet_amount?: number
          bet_id?: string
          created_at?: string | null
          id?: string
          multiplier?: number
          round_id?: string
          user_id?: string
          win_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "winners_bet_id_fkey"
            columns: ["bet_id"]
            isOneToOne: false
            referencedRelation: "bets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "winners_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "game_rounds"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      all_bets: {
        Row: {
          animal_name: string | null
          animal_number: string | null
          bet_amount: number | null
          created_at: string | null
          currency: string | null
          data_source: string | null
          id: string | null
          is_winner: boolean | null
          location_id: string | null
          origin: Database["public"]["Enums"]["bet_origin"] | null
          payout_amount: number | null
          placed_by_staff_id: string | null
          placed_for_user_id: string | null
          potential_win: number | null
          round_id: string | null
          shift_id: string | null
          updated_at: string | null
          user_id: string | null
        }
        Relationships: []
      }
      all_game_rounds: {
        Row: {
          created_at: string | null
          data_source: string | null
          end_time: string | null
          house_profit: number | null
          id: string | null
          round_number: number | null
          start_time: string | null
          status: string | null
          total_bets_amount: number | null
          total_payouts: number | null
          winning_animal: string | null
          winning_number: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      _b32_decode: { Args: { p_input: string }; Returns: string }
      _totp: {
        Args: { p_at_time: number; p_secret_base32: string }
        Returns: number
      }
      add_balance: {
        Args: { amount: number; user_uuid: string }
        Returns: number
      }
      archive_old_game_data: {
        Args: { p_batch_size?: number; p_days_to_keep?: number }
        Returns: Json
      }
      audit_log: {
        Args: {
          p_action: string
          p_after?: Json
          p_before?: Json
          p_chain_id?: number
          p_target_id?: string
          p_target_type: string
        }
        Returns: number
      }
      check_and_finish_round: { Args: never; Returns: Json }
      cleanup_old_game_data: { Args: never; Returns: undefined }
      client_ip_text: { Args: never; Returns: string }
      close_shift: {
        Args: { p_closing_float: number; p_notes?: string; p_shift_id: string }
        Returns: {
          closing_float: number
          expected_cash: number
          message: string
          shift_id: string
          success: boolean
          variance: number
        }[]
      }
      create_staff_session: {
        Args: {
          p_device_id?: string
          p_ip_address?: unknown
          p_staff_id: string
          p_user_agent?: string
        }
        Returns: {
          expires_at: string
          refresh_token: string
          session_token: string
        }[]
      }
      current_staff: {
        Args: never
        Returns: {
          created_at: string
          created_by: string | null
          email: string
          first_name: string
          id: string
          is_active: boolean
          last_name: string
          location_id: string | null
          mfa_backup_codes: Json | null
          mfa_enrolled_at: string | null
          mfa_secret: string | null
          phone_number: string | null
          role: Database["public"]["Enums"]["staff_role"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "staff"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      current_staff_id: { Args: never; Returns: string }
      current_staff_location: { Args: never; Returns: string }
      current_staff_role: {
        Args: never
        Returns: Database["public"]["Enums"]["staff_role"]
      }
      emergency_cleanup: {
        Args: { p_keep_last_n_rounds?: number }
        Returns: Json
      }
      enroll_mfa: {
        Args: { p_staff_id: string; p_totp_secret: string }
        Returns: {
          backup_code: string
        }[]
      }
      finish_expired_rounds: { Args: never; Returns: number }
      get_active_round: { Args: never; Returns: string }
      get_archive_status: { Args: never; Returns: Json }
      get_game_setting: { Args: { setting_key: string }; Returns: number }
      get_staff_login_data: {
        Args: { p_email: string }
        Returns: {
          failed_attempts: number
          is_active: boolean
          locked_until: string
          password_hash: string
          requires_reset: boolean
          role: Database["public"]["Enums"]["staff_role"]
          staff_id: string
        }[]
      }
      get_staff_session_data: {
        Args: { p_client_ip?: string; p_user_id: string }
        Returns: Json
      }
      get_user_balance: { Args: { user_uuid: string }; Returns: number }
      get_user_bets_for_round: {
        Args: { p_round_id: string; p_user_id: string }
        Returns: {
          animal_name: string
          animal_number: string
          bet_amount: number
          created_at: string
          id: string
          is_winner: boolean
          payout_amount: number
          potential_win: number
        }[]
      }
      is_admin: { Args: never; Returns: boolean }
      is_disposable_email: { Args: { email_address: string }; Returns: boolean }
      list_active_staff_sessions: {
        Args: { p_staff_id: string }
        Returns: {
          device_id: string
          device_label: string
          expires_at: string
          ip_address: unknown
          last_seen_at: string
          session_id: string
          user_agent: string
        }[]
      }
      log_balance_transaction: {
        Args: {
          descr?: string
          new_bal: number
          prev_balance: number
          ref_id?: string
          trans_type: string
          user_uuid: string
        }
        Returns: string
      }
      open_shift: {
        Args: {
          p_currency?: string
          p_location_id: string
          p_opening_float?: number
          p_staff_id: string
        }
        Returns: {
          message: string
          shift_id: string
          success: boolean
        }[]
      }
      place_bet: {
        Args: {
          p_animal_name: string
          p_animal_number: string
          p_bet_amount: number
          p_currency?: string
          p_round_id: string
          p_user_id: string
        }
        Returns: Json
      }
      place_bet_taquilla: {
        Args: {
          p_animal_name: string
          p_animal_number: string
          p_bet_amount: number
          p_currency?: string
          p_round_id: string
          p_shift_id?: string
          p_user_id: string
        }
        Returns: {
          bet_id: string
          currency: string
          message: string
          new_balance: number
          potential_win: number
          success: boolean
        }[]
      }
      place_multiple_bets: {
        Args: {
          p_bets: Json
          p_currency?: string
          p_round_id: string
          p_user_id: string
        }
        Returns: Json
      }
      process_round_winners: { Args: { p_round_id: string }; Returns: Json }
      record_staff_login_attempt: {
        Args: { p_staff_id: string; p_success: boolean }
        Returns: undefined
      }
      refresh_staff_session: {
        Args: { p_current_refresh_token: string }
        Returns: {
          expires_at: string
          refresh_token: string
          session_token: string
        }[]
      }
      reset_staff_password: {
        Args: { p_new_password_hash: string; p_target_staff_id: string }
        Returns: undefined
      }
      revoke_staff_session: {
        Args: { p_session_token: string }
        Returns: undefined
      }
      search_archived_rounds: {
        Args: {
          p_end_date?: string
          p_limit?: number
          p_offset?: number
          p_round_number?: number
          p_start_date?: string
        }
        Returns: {
          archived_at: string
          bets_count: number
          end_time: string
          house_profit: number
          id: string
          round_number: number
          start_time: string
          total_bets_amount: number
          total_payouts: number
          winners_count: number
          winning_animal: string
          winning_number: string
        }[]
      }
      search_user_archived_bets: {
        Args: {
          p_end_date?: string
          p_limit?: number
          p_offset?: number
          p_only_winners?: boolean
          p_start_date?: string
          p_user_id: string
        }
        Returns: {
          animal_name: string
          animal_number: string
          bet_amount: number
          created_at: string
          id: string
          is_winner: boolean
          payout_amount: number
          round_number: number
          winning_number: string
        }[]
      }
      staff_login_audit: {
        Args: {
          p_ip?: string
          p_reason?: string
          p_staff_id: string
          p_success: boolean
        }
        Returns: undefined
      }
      subtract_balance: {
        Args: { amount: number; user_uuid: string }
        Returns: number
      }
      taquilla_recharge: {
        Args: {
          p_amount: number
          p_currency?: string
          p_reason?: string
          p_shift_id: string
          p_user_id: string
        }
        Returns: {
          message: string
          new_balance: number
          success: boolean
        }[]
      }
      update_daily_stats: { Args: { p_date?: string }; Returns: Json }
      update_user_balance: {
        Args: { amount: number; operation: string; user_uuid: string }
        Returns: number
      }
      validate_staff_session: {
        Args: { p_ip_address?: unknown; p_session_token: string }
        Returns: {
          email: string
          first_name: string
          last_name: string
          role: Database["public"]["Enums"]["staff_role"]
          staff_id: string
        }[]
      }
      verify_audit_chain: {
        Args: { p_chain_id?: number }
        Returns: {
          broken_seq: number
          message: string
          ok: boolean
        }[]
      }
      verify_mfa_code: {
        Args: { p_code: string; p_staff_id: string }
        Returns: boolean
      }
    }
    Enums: {
      actor_type: "staff" | "system" | "player"
      bet_origin: "web" | "taquilla"
      cash_movement_type:
        | "recharge"
        | "withdrawal"
        | "payout"
        | "adjustment_in"
        | "adjustment_out"
        | "opening_float"
        | "closing_float"
      shift_status: "open" | "closed" | "reconciled" | "voided"
      staff_role:
        | "admin_super"
        | "admin_financial"
        | "admin_viewer"
        | "taquilla_operator"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      actor_type: ["staff", "system", "player"],
      bet_origin: ["web", "taquilla"],
      cash_movement_type: [
        "recharge",
        "withdrawal",
        "payout",
        "adjustment_in",
        "adjustment_out",
        "opening_float",
        "closing_float",
      ],
      shift_status: ["open", "closed", "reconciled", "voided"],
      staff_role: [
        "admin_super",
        "admin_financial",
        "admin_viewer",
        "taquilla_operator",
      ],
    },
  },
} as const
