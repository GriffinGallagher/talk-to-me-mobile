export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.1";
  };
  public: {
    Tables: {
      call_requests: {
        Row: {
          city: string | null;
          created_at: string;
          from_user_id: string;
          id: string;
          invitee_ready: boolean | null;
          inviter_ready: boolean | null;
          queue_type: string;
          room_created: boolean | null;
          state: string | null;
          status: string;
          to_user_id: string;
          university_id: string | null;
          updated_at: string;
        };
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
      video_calls: {
        Row: {
          call_duration_seconds: number | null;
          call_request_id: string;
          call_started_at: string | null;
          created_at: string;
          daily_room_name: string;
          daily_room_url: string;
          ended_at: string | null;
          id: string;
          participant_1: string;
          participant_1_joined: boolean;
          participant_2: string;
          participant_2_joined: boolean;
          queue_type: string;
          status: string;
        };
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
    };
    Views: Record<string, unknown>;
    Functions: Record<string, unknown>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, unknown>;
  };
};
