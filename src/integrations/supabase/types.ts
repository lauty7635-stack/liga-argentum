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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      chat_conversations: {
        Row: {
          created_at: string
          id: string
          user_a: string | null
          user_b: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          user_a?: string | null
          user_b?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          user_a?: string | null
          user_b?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_conversations_user_a_fkey"
            columns: ["user_a"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_user_b_fkey"
            columns: ["user_b"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          author_id: string
          body: string
          conversation_id: string
          created_at: string
          deleted: boolean
          id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          conversation_id: string
          created_at?: string
          deleted?: boolean
          id?: string
        }
        Update: {
          author_id?: string
          body?: string
          conversation_id?: string
          created_at?: string
          deleted?: boolean
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_reads: {
        Row: {
          conversation_id: string
          read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_reads_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_reads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      football_players: {
        Row: {
          acquired_at: string | null
          created_at: string
          id: string
          name: string
          not_for_sale: boolean
          position: string
          rating: number
          team_id: string | null
          value: number
        }
        ComputedFields: never
        Insert: {
          acquired_at?: string | null
          created_at?: string
          id?: string
          name: string
          not_for_sale?: boolean
          position: string
          rating: number
          team_id?: string | null
          value?: number
        }
        Update: {
          acquired_at?: string | null
          created_at?: string
          id?: string
          name?: string
          not_for_sale?: boolean
          position?: string
          rating?: number
          team_id?: string | null
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "football_players_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      league_invitation_settings: {
        Row: {
          code_hash: string | null
          id: boolean
        }
        ComputedFields: never
        Insert: {
          code_hash?: string | null
          id?: boolean
        }
        Update: {
          code_hash?: string | null
          id?: boolean
        }
        Relationships: []
      }
      league_seasons: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      league_tournaments: {
        Row: {
          created_at: string
          draw_points: number
          id: string
          loss_points: number
          name: string
          playoff_format: string
          playoff_qualifiers: number
          regular_format: string
          season_id: string
          status: string
          tie_breakers: string[]
          win_points: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          draw_points?: number
          id?: string
          loss_points?: number
          name: string
          playoff_format?: string
          playoff_qualifiers?: number
          regular_format?: string
          season_id: string
          status?: string
          tie_breakers?: string[]
          win_points?: number
        }
        Update: {
          created_at?: string
          draw_points?: number
          id?: string
          loss_points?: number
          name?: string
          playoff_format?: string
          playoff_qualifiers?: number
          regular_format?: string
          season_id?: string
          status?: string
          tie_breakers?: string[]
          win_points?: number
        }
        Relationships: [
          {
            foreignKeyName: "league_tournaments_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "league_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      market_auctions: {
        Row: {
          amount: number
          created_at: string
          ends_at: string
          id: string
          increment: number
          leader_team_id: string
          original_team_id: string | null
          player_id: string
          status: string
          transfer_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          ends_at: string
          id?: string
          increment: number
          leader_team_id: string
          original_team_id?: string | null
          player_id: string
          status?: string
          transfer_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          ends_at?: string
          id?: string
          increment?: number
          leader_team_id?: string
          original_team_id?: string | null
          player_id?: string
          status?: string
          transfer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "market_auctions_leader_team_id_fkey"
            columns: ["leader_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "market_auctions_original_team_id_fkey"
            columns: ["original_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "market_auctions_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "football_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "market_auctions_transfer_id_fkey"
            columns: ["transfer_id"]
            isOneToOne: false
            referencedRelation: "market_transfers"
            referencedColumns: ["id"]
          },
        ]
      }
      market_bids: {
        Row: {
          amount: number
          auction_id: string
          created_at: string
          id: string
          team_id: string
          withdrawn_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          auction_id: string
          created_at?: string
          id?: string
          team_id: string
          withdrawn_at?: string | null
        }
        Update: {
          amount?: number
          auction_id?: string
          created_at?: string
          id?: string
          team_id?: string
          withdrawn_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "market_bids_auction_id_fkey"
            columns: ["auction_id"]
            isOneToOne: false
            referencedRelation: "market_auctions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "market_bids_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      market_news: {
        Row: {
          amount: number | null
          body: string
          created_at: string
          deleted: boolean
          event_type: string
          id: string
          pinned: boolean
          player_info: Json | null
          team_ids: string[]
          title: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          body?: string
          created_at?: string
          deleted?: boolean
          event_type: string
          id?: string
          pinned?: boolean
          player_info?: Json | null
          team_ids?: string[]
          title: string
        }
        Update: {
          amount?: number | null
          body?: string
          created_at?: string
          deleted?: boolean
          event_type?: string
          id?: string
          pinned?: boolean
          player_info?: Json | null
          team_ids?: string[]
          title?: string
        }
        Relationships: []
      }
      market_offers: {
        Row: {
          buyer_id: string
          cash: number
          created_at: string
          exchange_ids: string[]
          id: string
          player_id: string
          seller_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          cash: number
          created_at?: string
          exchange_ids?: string[]
          id?: string
          player_id: string
          seller_id: string
          status?: string
        }
        Update: {
          buyer_id?: string
          cash?: number
          created_at?: string
          exchange_ids?: string[]
          id?: string
          player_id?: string
          seller_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "market_offers_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "market_offers_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "football_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "market_offers_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      market_releases: {
        Row: {
          amount: number
          created_at: string
          id: string
          player_id: string
          reversed_at: string | null
          team_id: string
          window_number: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          player_id: string
          reversed_at?: string | null
          team_id: string
          window_number: number
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          player_id?: string
          reversed_at?: string | null
          team_id?: string
          window_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "market_releases_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "football_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "market_releases_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      market_settings: {
        Row: {
          auction_minutes: number
          extension_minutes: number
          extension_threshold: number
          id: boolean
          increment_percent: number
          is_open: boolean
          minimum_roster: number
          release_cooldown_hours: number
          release_limit: number
          release_percent: number
          window_number: number
        }
        ComputedFields: never
        Insert: {
          auction_minutes?: number
          extension_minutes?: number
          extension_threshold?: number
          id?: boolean
          increment_percent?: number
          is_open?: boolean
          minimum_roster?: number
          release_cooldown_hours?: number
          release_limit?: number
          release_percent?: number
          window_number?: number
        }
        Update: {
          auction_minutes?: number
          extension_minutes?: number
          extension_threshold?: number
          id?: boolean
          increment_percent?: number
          is_open?: boolean
          minimum_roster?: number
          release_cooldown_hours?: number
          release_limit?: number
          release_percent?: number
          window_number?: number
        }
        Relationships: []
      }
      market_transfers: {
        Row: {
          buyer_id: string
          cash: number
          created_at: string
          id: string
          items: NonNullable<Json>
          offer_id: string | null
          reversed_at: string | null
          seller_id: string | null
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          cash: number
          created_at?: string
          id?: string
          items: NonNullable<Json>
          offer_id?: string | null
          reversed_at?: string | null
          seller_id?: string | null
        }
        Update: {
          buyer_id?: string
          cash?: number
          created_at?: string
          id?: string
          items?: NonNullable<Json>
          offer_id?: string | null
          reversed_at?: string | null
          seller_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "market_transfers_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "market_transfers_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "market_offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "market_transfers_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      personal_notices: {
        Row: {
          body: string
          created_at: string
          id: string
          read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "personal_notices_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          display_name: string
          id: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          display_name?: string
          id: string
          username?: string | null
        }
        Update: {
          display_name?: string
          id?: string
          username?: string | null
        }
        Relationships: []
      }
      teams: {
        Row: {
          budget: number
          created_at: string
          crest_url: string | null
          id: string
          is_no_coach: boolean
          name: string
          owner_id: string | null
        }
        ComputedFields: never
        Insert: {
          budget?: number
          created_at?: string
          crest_url?: string | null
          id?: string
          is_no_coach?: boolean
          name: string
          owner_id?: string | null
        }
        Update: {
          budget?: number
          created_at?: string
          crest_url?: string | null
          id?: string
          is_no_coach?: boolean
          name?: string
          owner_id?: string | null
        }
        Relationships: []
      }
      tournament_matches: {
        Row: {
          away_goals: number | null
          away_team_id: string
          created_at: string
          home_goals: number | null
          home_team_id: string
          id: string
          result_confirmed_by: string | null
          result_submitted_by: string | null
          round_number: number
          scheduled_at: string | null
          status: string
          tournament_id: string
        }
        ComputedFields: never
        Insert: {
          away_goals?: number | null
          away_team_id: string
          created_at?: string
          home_goals?: number | null
          home_team_id: string
          id?: string
          result_confirmed_by?: string | null
          result_submitted_by?: string | null
          round_number: number
          scheduled_at?: string | null
          status?: string
          tournament_id: string
        }
        Update: {
          away_goals?: number | null
          away_team_id?: string
          created_at?: string
          home_goals?: number | null
          home_team_id?: string
          id?: string
          result_confirmed_by?: string | null
          result_submitted_by?: string | null
          round_number?: number
          scheduled_at?: string | null
          status?: string
          tournament_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_matches_away_team_id_fkey"
            columns: ["away_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_home_team_id_fkey"
            columns: ["home_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_result_confirmed_by_fkey"
            columns: ["result_confirmed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_result_submitted_by_fkey"
            columns: ["result_submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "league_tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_teams: {
        Row: {
          team_id: string
          tournament_id: string
        }
        ComputedFields: never
        Insert: {
          team_id: string
          tournament_id: string
        }
        Update: {
          team_id?: string
          tournament_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_teams_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_teams_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "league_tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      chat_action: {
        Args: { _action: string; _body?: string; _id?: string }
        Returns: string
      }
      chat_directory: {
        Args: Record<PropertyKey, never>
        Returns: {
          team_name: string
          user_id: string
          username: string
        }[]
      }
      chat_unread: {
        Args: Record<PropertyKey, never>
        Returns: {
          conversation_id: string
          unread: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      liga_needs_invitation: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      liga_registration_error: {
        Args: { _invitation: string; _username: string }
        Returns: string
      }
      liga_set_invitation: { Args: { _code: string }; Returns: undefined }
      market_action: {
        Args: {
          _action: string
          _cash?: number
          _exchange?: string[]
          _id?: string
          _open?: boolean
        }
        Returns: string
      }
      market_auction_action: {
        Args: {
          _action: string
          _amount?: number
          _config?: Json
          _id?: string
        }
        Returns: string
      }
      market_auction_snapshot: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      market_movements: { Args: { _team: string }; Returns: Json }
      market_news_action: {
        Args: { _action: string; _body?: string; _id?: string; _title?: string }
        Returns: string
      }
      market_notice: {
        Args: { _body: string; _team: string }
        Returns: undefined
      }
      market_publish: {
        Args: {
          _amount?: number
          _body?: string
          _player?: string
          _teams?: string[]
          _title: string
          _type: string
        }
        Returns: undefined
      }
      market_reserved: { Args: { _team: string }; Returns: number }
      market_resolve_due: { Args: Record<PropertyKey, never>; Returns: number }
      market_withdraw_bid: { Args: { _auction: string }; Returns: string }
      tournament_configure: {
        Args: { _config: Json; _id: string; _team_ids: string[] }
        Returns: undefined
      }
      tournament_generate: {
        Args: { _confirm?: boolean; _id: string; _matches: Json }
        Returns: number
      }
    }
    Enums: {
      app_role: "admin" | "jugador"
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
      app_role: ["admin", "jugador"],
    },
  },
} as const
