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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      blocks: {
        Row: {
          blocked_user_id: string
          blocker_id: string
          created_at: string
          id: string
        }
        Insert: {
          blocked_user_id: string
          blocker_id: string
          created_at?: string
          id?: string
        }
        Update: {
          blocked_user_id?: string
          blocker_id?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      universities: {
        Row: {
          id: string
          name: string
          state_code: string | null
          logo_url: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          state_code?: string | null
          logo_url?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          state_code?: string | null
          logo_url?: string | null
          created_at?: string
        }
        Relationships: []
      }
      call_requests: {
        Row: {
          city: string | null
          created_at: string
          from_user_id: string
          id: string
          invitee_ready: boolean | null
          inviter_ready: boolean | null
          queue_type: string
          room_created: boolean | null
          state: string | null
          status: string
          to_user_id: string
          university_id: string | null
          updated_at: string
        }
        Insert: {
          city?: string | null
          created_at?: string
          from_user_id: string
          id?: string
          invitee_ready?: boolean | null
          inviter_ready?: boolean | null
          queue_type?: string
          room_created?: boolean | null
          state?: string | null
          status?: string
          to_user_id: string
          university_id?: string | null
          updated_at?: string
        }
        Update: {
          city?: string | null
          created_at?: string
          from_user_id?: string
          id?: string
          invitee_ready?: boolean | null
          inviter_ready?: boolean | null
          queue_type?: string
          room_created?: boolean | null
          state?: string | null
          status?: string
          to_user_id?: string
          university_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      likes: {
        Row: {
          action_type: string
          created_at: string
          from_user_id: string
          id: string
          to_user_id: string
          video_call_id: string | null
        }
        Insert: {
          action_type?: string
          created_at?: string
          from_user_id: string
          id?: string
          to_user_id: string
          video_call_id?: string | null
        }
        Update: {
          action_type?: string
          created_at?: string
          from_user_id?: string
          id?: string
          to_user_id?: string
          video_call_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "likes_video_call_id_fkey"
            columns: ["video_call_id"]
            isOneToOne: false
            referencedRelation: "video_calls"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_photos: {
        Row: {
          created_at: string
          display_order: number
          id: string
          storage_path: string
          user_id: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          storage_path: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          storage_path?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          age: number
          age_preference_max: number | null
          age_preference_min: number | null
          city: string | null
          created_at: string
          email_verified: boolean
          first_name: string
          gender: string | null
          id: string
          phone_number: string
          phone_verified: boolean
          profile_setup_complete: boolean
          sexual_orientation: string | null
          state: string | null
          university_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          age: number
          age_preference_max?: number | null
          age_preference_min?: number | null
          city?: string | null
          created_at?: string
          email_verified?: boolean
          first_name: string
          gender?: string | null
          id?: string
          phone_number: string
          phone_verified?: boolean
          profile_setup_complete?: boolean
          sexual_orientation?: string | null
          state?: string | null
          university_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          age?: number
          age_preference_max?: number | null
          age_preference_min?: number | null
          city?: string | null
          created_at?: string
          email_verified?: boolean
          first_name?: string
          gender?: string | null
          id?: string
          phone_number?: string
          phone_verified?: boolean
          profile_setup_complete?: boolean
          sexual_orientation?: string | null
          state?: string | null
          university_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          id: string
          reason: string | null
          reported_user_id: string
          reporter_id: string
          video_call_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          reason?: string | null
          reported_user_id: string
          reporter_id: string
          video_call_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string | null
          reported_user_id?: string
          reporter_id?: string
          video_call_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reports_video_call_id_fkey"
            columns: ["video_call_id"]
            isOneToOne: false
            referencedRelation: "video_calls"
            referencedColumns: ["id"]
          },
        ]
      }
      video_calls: {
        Row: {
          call_duration_seconds: number | null
          call_request_id: string
          call_started_at: string | null
          created_at: string
          daily_room_name: string
          daily_room_url: string
          ended_at: string | null
          id: string
          participant_1: string
          participant_1_joined: boolean
          participant_2: string
          participant_2_joined: boolean
          queue_type: string
          status: string
        }
        Insert: {
          call_duration_seconds?: number | null
          call_request_id: string
          call_started_at?: string | null
          created_at?: string
          daily_room_name: string
          daily_room_url: string
          ended_at?: string | null
          id?: string
          participant_1: string
          participant_1_joined?: boolean
          participant_2: string
          participant_2_joined?: boolean
          queue_type?: string
          status?: string
        }
        Update: {
          call_duration_seconds?: number | null
          call_request_id?: string
          call_started_at?: string | null
          created_at?: string
          daily_room_name?: string
          daily_room_url?: string
          ended_at?: string | null
          id?: string
          participant_1?: string
          participant_1_joined?: boolean
          participant_2?: string
          participant_2_joined?: boolean
          queue_type?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_calls_call_request_id_fkey"
            columns: ["call_request_id"]
            isOneToOne: true
            referencedRelation: "call_requests"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      browsable_profiles: {
        Row: {
          age: number | null
          city: string | null
          created_at: string | null
          first_name: string | null
          gender: string | null
          id: string | null
          sexual_orientation: string | null
          state: string | null
          user_id: string | null
        }
        Insert: {
          age?: number | null
          city?: string | null
          created_at?: string | null
          first_name?: string | null
          gender?: string | null
          id?: string | null
          sexual_orientation?: string | null
          state?: string | null
          user_id?: string | null
        }
        Update: {
          age?: number | null
          city?: string | null
          created_at?: string | null
          first_name?: string | null
          gender?: string | null
          id?: string | null
          sexual_orientation?: string | null
          state?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      get_blocked_user_ids: { Args: { user_uuid: string }; Returns: string[] }
      get_user_city: { Args: { user_uuid: string }; Returns: string }
      get_user_state: { Args: { user_uuid: string }; Returns: string }
      is_blocked_pair: {
        Args: { user_a: string; user_b: string }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
