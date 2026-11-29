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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      asset_approvals: {
        Row: {
          asset_id: string
          created_at: string
          tx_signature: string
          user_id: string
        }
        Insert: {
          asset_id: string
          created_at?: string
          tx_signature: string
          user_id: string
        }
        Update: {
          asset_id?: string
          created_at?: string
          tx_signature?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_approvals_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_approvals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      assets: {
        Row: {
          collection_id: string
          created_at: string
          description: string
          document_type: Database["public"]["Enums"]["asset_document_type"]
          file_uri: string
          id: string
          language: Database["public"]["Enums"]["asset_language"]
          metadata_uri: string
          mint_tx_signature: string | null
          nft_address: string
          price_usd: number | null
          proposal_pda: string | null
          proposal_tx_signature: string | null
          title: string
          transaction_index: number | null
          version: string
          whats_new: string | null
        }
        Insert: {
          collection_id: string
          created_at?: string
          description: string
          document_type: Database["public"]["Enums"]["asset_document_type"]
          file_uri: string
          id?: string
          language: Database["public"]["Enums"]["asset_language"]
          metadata_uri: string
          mint_tx_signature?: string | null
          nft_address: string
          price_usd?: number | null
          proposal_pda?: string | null
          proposal_tx_signature?: string | null
          title: string
          transaction_index?: number | null
          version: string
          whats_new?: string | null
        }
        Update: {
          collection_id?: string
          created_at?: string
          description?: string
          document_type?: Database["public"]["Enums"]["asset_document_type"]
          file_uri?: string
          id?: string
          language?: Database["public"]["Enums"]["asset_language"]
          metadata_uri?: string
          mint_tx_signature?: string | null
          nft_address?: string
          price_usd?: number | null
          proposal_pda?: string | null
          proposal_tx_signature?: string | null
          title?: string
          transaction_index?: number | null
          version?: string
          whats_new?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assets_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
        ]
      }
      collection_members: {
        Row: {
          collection_id: string
          created_at: string
          is_creator: boolean
          user_id: string
        }
        Insert: {
          collection_id: string
          created_at?: string
          is_creator?: boolean
          user_id: string
        }
        Update: {
          collection_id?: string
          created_at?: string
          is_creator?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collection_members_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collection_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      collections: {
        Row: {
          created_at: string
          creator_id: string
          description: string
          field: Database["public"]["Enums"]["collection_field"]
          id: string
          keywords: string[]
          mode: Database["public"]["Enums"]["collection_mode"]
          multisig_pda: string | null
          name: string
          nft_address: string
          revenue_vault: string | null
          tx_signature: string
          uri: string
        }
        Insert: {
          created_at?: string
          creator_id: string
          description: string
          field: Database["public"]["Enums"]["collection_field"]
          id?: string
          keywords: string[]
          mode: Database["public"]["Enums"]["collection_mode"]
          multisig_pda?: string | null
          name: string
          nft_address: string
          revenue_vault?: string | null
          tx_signature: string
          uri: string
        }
        Update: {
          created_at?: string
          creator_id?: string
          description?: string
          field?: Database["public"]["Enums"]["collection_field"]
          id?: string
          keywords?: string[]
          mode?: Database["public"]["Enums"]["collection_mode"]
          multisig_pda?: string | null
          name?: string
          nft_address?: string
          revenue_vault?: string | null
          tx_signature?: string
          uri?: string
        }
        Relationships: [
          {
            foreignKeyName: "collections_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      purchases: {
        Row: {
          buyer_id: string
          collection_id: string
          created_at: string
          expires_at: string
          id: string
          major: number
          paid_usd: number
          tx_signature: string
        }
        Insert: {
          buyer_id: string
          collection_id: string
          created_at?: string
          expires_at?: string
          id?: string
          major: number
          paid_usd: number
          tx_signature: string
        }
        Update: {
          buyer_id?: string
          collection_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          major?: number
          paid_usd?: number
          tx_signature?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchases_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchases_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          id: string
          name: string | null
          privy_id: string
          wallet_address: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string | null
          privy_id: string
          wallet_address: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string | null
          privy_id?: string
          wallet_address?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      asset_document_type:
        | "Article"
        | "Thesis or dissertation"
        | "Literature review"
        | "Research proposal"
        | "Report"
        | "Other"
      asset_language: "English" | "Spanish" | "Portuguese" | "Other"
      collection_field:
        | "Biology"
        | "Chemistry"
        | "Physics"
        | "Medicine"
        | "Engineering"
        | "Computer science"
        | "Economics"
        | "Social sciences"
        | "Other"
      collection_mode: "solo" | "team"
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
      asset_document_type: [
        "Article",
        "Thesis or dissertation",
        "Literature review",
        "Research proposal",
        "Report",
        "Other",
      ],
      asset_language: ["English", "Spanish", "Portuguese", "Other"],
      collection_field: [
        "Biology",
        "Chemistry",
        "Physics",
        "Medicine",
        "Engineering",
        "Computer science",
        "Economics",
        "Social sciences",
        "Other",
      ],
      collection_mode: ["solo", "team"],
    },
  },
} as const
