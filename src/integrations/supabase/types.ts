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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admin_audit: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          details: Json | null
          id: string
          ip_address: string | null
          target_id: string | null
          target_type: string | null
        }
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      blacklist: {
        Row: {
          added_by: string | null
          created_at: string
          id: string
          number_plate: string
          reason: string
        }
        Insert: {
          added_by?: string | null
          created_at?: string
          id?: string
          number_plate: string
          reason: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          id?: string
          number_plate?: string
          reason?: string
        }
        Relationships: []
      }
      bookings: {
        Row: {
          created_at: string
          dl_photo_url: string | null
          end_time: string
          face_match_score: number | null
          face_verified_at: string | null
          id: string
          live_photo_url: string | null
          reward_points_earned: number
          reward_points_redeemed: number
          slot_id: string | null
          start_time: string
          status: Database["public"]["Enums"]["booking_status"]
          total_amount: number
          updated_at: string
          user_id: string
          vehicle_id: string | null
          zone_id: string
        }
        Insert: {
          created_at?: string
          dl_photo_url?: string | null
          end_time: string
          face_match_score?: number | null
          face_verified_at?: string | null
          id?: string
          live_photo_url?: string | null
          reward_points_earned?: number
          reward_points_redeemed?: number
          slot_id?: string | null
          start_time: string
          status?: Database["public"]["Enums"]["booking_status"]
          total_amount?: number
          updated_at?: string
          user_id: string
          vehicle_id?: string | null
          zone_id: string
        }
        Update: {
          created_at?: string
          dl_photo_url?: string | null
          end_time?: string
          face_match_score?: number | null
          face_verified_at?: string | null
          id?: string
          live_photo_url?: string | null
          reward_points_earned?: number
          reward_points_redeemed?: number
          slot_id?: string | null
          start_time?: string
          status?: Database["public"]["Enums"]["booking_status"]
          total_amount?: number
          updated_at?: string
          user_id?: string
          vehicle_id?: string | null
          zone_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "parking_slots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: false
            referencedRelation: "parking_zones"
            referencedColumns: ["id"]
          },
        ]
      }
      chatbot_sessions: {
        Row: {
          created_at: string
          id: string
          messages: Json
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          messages?: Json
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          messages?: Json
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      driving_licenses: {
        Row: {
          created_at: string
          document_url: string | null
          expiry_date: string | null
          id: string
          license_number: string
          name_on_license: string
          user_id: string
          verified: boolean
        }
        Insert: {
          created_at?: string
          document_url?: string | null
          expiry_date?: string | null
          id?: string
          license_number: string
          name_on_license: string
          user_id: string
          verified?: boolean
        }
        Update: {
          created_at?: string
          document_url?: string | null
          expiry_date?: string | null
          id?: string
          license_number?: string
          name_on_license?: string
          user_id?: string
          verified?: boolean
        }
        Relationships: []
      }
      monthly_pass_payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          method: string
          pass_id: string
          status: string
          transaction_ref: string | null
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          method?: string
          pass_id: string
          status?: string
          transaction_ref?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          method?: string
          pass_id?: string
          status?: string
          transaction_ref?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "monthly_pass_payments_pass_id_fkey"
            columns: ["pass_id"]
            isOneToOne: false
            referencedRelation: "monthly_passes"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_passes: {
        Row: {
          amount: number
          approved_at: string | null
          approved_by: string | null
          created_at: string
          duration_months: number
          email: string
          end_date: string | null
          id: string
          notes: string | null
          owner_name: string
          pass_id: string
          payment_ref: string | null
          payment_status: string
          phone: string
          qr_payload: string | null
          start_date: string | null
          status: Database["public"]["Enums"]["monthly_pass_status"]
          updated_at: string
          user_id: string
          vehicle_number: string
          vehicle_type: string
          zone_id: string | null
        }
        Insert: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          duration_months: number
          email: string
          end_date?: string | null
          id?: string
          notes?: string | null
          owner_name: string
          pass_id?: string
          payment_ref?: string | null
          payment_status?: string
          phone: string
          qr_payload?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["monthly_pass_status"]
          updated_at?: string
          user_id: string
          vehicle_number: string
          vehicle_type?: string
          zone_id?: string | null
        }
        Update: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          duration_months?: number
          email?: string
          end_date?: string | null
          id?: string
          notes?: string | null
          owner_name?: string
          pass_id?: string
          payment_ref?: string | null
          payment_status?: string
          phone?: string
          qr_payload?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["monthly_pass_status"]
          updated_at?: string
          user_id?: string
          vehicle_number?: string
          vehicle_type?: string
          zone_id?: string | null
        }
        Relationships: []
      }
      parking_slots: {
        Row: {
          id: string
          last_updated: string
          sensor_distance: number | null
          slot_number: string
          status: Database["public"]["Enums"]["slot_status"]
          zone_id: string
        }
        Insert: {
          id?: string
          last_updated?: string
          sensor_distance?: number | null
          slot_number: string
          status?: Database["public"]["Enums"]["slot_status"]
          zone_id: string
        }
        Update: {
          id?: string
          last_updated?: string
          sensor_distance?: number | null
          slot_number?: string
          status?: Database["public"]["Enums"]["slot_status"]
          zone_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "parking_slots_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: false
            referencedRelation: "parking_zones"
            referencedColumns: ["id"]
          },
        ]
      }
      parking_zones: {
        Row: {
          code: string
          created_at: string
          description: string | null
          hourly_rate: number
          id: string
          name: string
          total_slots: number
        }
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          hourly_rate?: number
          id?: string
          name: string
          total_slots?: number
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          hourly_rate?: number
          id?: string
          name?: string
          total_slots?: number
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          booking_id: string
          created_at: string
          id: string
          method: string
          status: Database["public"]["Enums"]["payment_status"]
          transaction_ref: string | null
          user_id: string
        }
        Insert: {
          amount: number
          booking_id: string
          created_at?: string
          id?: string
          method?: string
          status?: Database["public"]["Enums"]["payment_status"]
          transaction_ref?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          booking_id?: string
          created_at?: string
          id?: string
          method?: string
          status?: Database["public"]["Enums"]["payment_status"]
          transaction_ref?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          face_photo_url: string | null
          id: string
          onboarding_complete: boolean
          suspended: boolean
          system_user_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          face_photo_url?: string | null
          id: string
          onboarding_complete?: boolean
          suspended?: boolean
          system_user_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          face_photo_url?: string | null
          id?: string
          onboarding_complete?: boolean
          suspended?: boolean
          system_user_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      rewards_ledger: {
        Row: {
          booking_id: string | null
          created_at: string
          id: string
          points: number
          reason: string
          user_id: string
        }
        Insert: {
          booking_id?: string | null
          created_at?: string
          id?: string
          points: number
          reason: string
          user_id: string
        }
        Update: {
          booking_id?: string | null
          created_at?: string
          id?: string
          points?: number
          reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rewards_ledger_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      system_config: {
        Row: {
          id: number
          max_booking_hours: number
          recognition_threshold: number
          reward_rate: number
          toll_base_charge: number
          updated_at: string
        }
        Insert: {
          id?: number
          max_booking_hours?: number
          recognition_threshold?: number
          reward_rate?: number
          toll_base_charge?: number
          updated_at?: string
        }
        Update: {
          id?: number
          max_booking_hours?: number
          recognition_threshold?: number
          reward_rate?: number
          toll_base_charge?: number
          updated_at?: string
        }
        Relationships: []
      }
      toll_log: {
        Row: {
          charge: number
          created_at: string
          direction: Database["public"]["Enums"]["toll_direction"]
          face_match_score: number | null
          id: string
          photo_url: string | null
          plate_recognized: string
          user_id: string | null
          vehicle_id: string | null
          zone_id: string | null
        }
        Insert: {
          charge?: number
          created_at?: string
          direction: Database["public"]["Enums"]["toll_direction"]
          face_match_score?: number | null
          id?: string
          photo_url?: string | null
          plate_recognized: string
          user_id?: string | null
          vehicle_id?: string | null
          zone_id?: string | null
        }
        Update: {
          charge?: number
          created_at?: string
          direction?: Database["public"]["Enums"]["toll_direction"]
          face_match_score?: number | null
          id?: string
          photo_url?: string | null
          plate_recognized?: string
          user_id?: string | null
          vehicle_id?: string | null
          zone_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "toll_log_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "toll_log_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: false
            referencedRelation: "parking_zones"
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
      vehicles: {
        Row: {
          color: string | null
          created_at: string
          id: string
          is_primary: boolean
          make: string | null
          model: string | null
          number_plate: string
          user_id: string
          vehicle_type: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          id?: string
          is_primary?: boolean
          make?: string | null
          model?: string | null
          number_plate: string
          user_id: string
          vehicle_type?: string
        }
        Update: {
          color?: string | null
          created_at?: string
          id?: string
          is_primary?: boolean
          make?: string | null
          model?: string | null
          number_plate?: string
          user_id?: string
          vehicle_type?: string
        }
        Relationships: []
      }
      webhook_keys: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          key_hash: string
          last_used_at: string | null
          name: string
          revoked: boolean
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          key_hash: string
          last_used_at?: string | null
          name: string
          revoked?: boolean
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          key_hash?: string
          last_used_at?: string | null
          name?: string
          revoked?: boolean
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_monthly_pass_id: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "user" | "admin" | "super_admin"
      booking_status:
        | "pending"
        | "confirmed"
        | "active"
        | "completed"
        | "cancelled"
        | "expired"
      monthly_pass_status:
        | "pending"
        | "active"
        | "expired"
        | "blocked"
        | "rejected"
      payment_status: "pending" | "succeeded" | "failed" | "refunded"
      slot_status: "free" | "occupied" | "reserved" | "maintenance"
      toll_direction: "entry" | "exit"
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
  public: {
    Enums: {
      app_role: ["user", "admin", "super_admin"],
      booking_status: [
        "pending",
        "confirmed",
        "active",
        "completed",
        "cancelled",
        "expired",
      ],
      monthly_pass_status: [
        "pending",
        "active",
        "expired",
        "blocked",
        "rejected",
      ],
      payment_status: ["pending", "succeeded", "failed", "refunded"],
      slot_status: ["free", "occupied", "reserved", "maintenance"],
      toll_direction: ["entry", "exit"],
    },
  },
} as const
