/**
 * Types alignés sur supabase/migrations/*_initial_schema.sql.
 * À remplacer par les types générés (`supabase gen types typescript`) dès qu'un
 * projet Supabase sera lié au dépôt.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json }
  | Json[];

export type CreationType = 'meme' | 'sticker';
export type ModerationStatus = 'published' | 'hidden' | 'removed';
export type ReportReason =
  | 'copyright'
  | 'inappropriate'
  | 'harassment'
  | 'spam'
  | 'other';
export type ReportStatus = 'pending' | 'resolved' | 'dismissed';
export type TemplateStatus = 'draft' | 'active' | 'archived';
export type CategoryType = 'meme' | 'sticker' | 'both';
export type UserRole = 'user' | 'admin';

type Timestamps = {
  created_at: string;
  updated_at: string | null;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Timestamps & {
          id: string;
          username: string | null;
          display_name: string | null;
          avatar_url: string | null;
          bio: string | null;
          role: UserRole;
        };
        Insert: {
          id: string;
          username?: string | null;
          display_name?: string | null;
          avatar_url?: string | null;
          bio?: string | null;
          role?: UserRole;
        };
        Update: {
          username?: string | null;
          display_name?: string | null;
          avatar_url?: string | null;
          bio?: string | null;
        };
      };
      categories: {
        Row: Timestamps & {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          type: CategoryType;
          is_active: boolean;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          type: CategoryType;
          is_active?: boolean;
        };
        Update: Partial<Database['public']['Tables']['categories']['Insert']>;
      };
      templates: {
        Row: Timestamps & {
          id: string;
          category_id: string | null;
          title: string;
          slug: string;
          description: string | null;
          type: CreationType;
          thumbnail_url: string | null;
          asset_url: string | null;
          project_data: Json | null;
          status: TemplateStatus;
        };
        Insert: {
          id?: string;
          category_id?: string | null;
          title: string;
          slug: string;
          description?: string | null;
          type: CreationType;
          thumbnail_url?: string | null;
          asset_url?: string | null;
          project_data?: Json | null;
          status?: TemplateStatus;
        };
        Update: Partial<Database['public']['Tables']['templates']['Insert']>;
      };
      projects: {
        Row: Timestamps & {
          id: string;
          user_id: string;
          title: string;
          type: CreationType;
          canvas_data: Json;
          thumbnail_url: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          type: CreationType;
          canvas_data: Json;
          thumbnail_url?: string | null;
        };
        Update: {
          title?: string;
          canvas_data?: Json;
          thumbnail_url?: string | null;
        };
      };
      creations: {
        Row: Timestamps & {
          id: string;
          user_id: string;
          project_id: string | null;
          category_id: string | null;
          title: string;
          description: string | null;
          type: CreationType;
          slug: string;
          image_url: string;
          thumbnail_url: string | null;
          file_format: string;
          width: number;
          height: number;
          status: ModerationStatus;
          likes_count: number;
          downloads_count: number;
        };
        Insert: {
          id?: string;
          user_id: string;
          project_id?: string | null;
          category_id?: string | null;
          title: string;
          description?: string | null;
          type: CreationType;
          slug: string;
          image_url: string;
          thumbnail_url?: string | null;
          file_format: string;
          width: number;
          height: number;
          status?: ModerationStatus;
        };
        Update: {
          title?: string;
          description?: string | null;
          category_id?: string | null;
        };
      };
      uploads: {
        Row: {
          id: string;
          user_id: string;
          creation_id: string | null;
          type: CreationType;
          storage_path: string;
          thumbnail_path: string;
          image_url: string;
          thumbnail_url: string;
          mime_type: 'image/png' | 'image/jpeg' | 'image/webp';
          width: number;
          height: number;
          byte_length: number;
          status: 'pending' | 'used' | 'deleted';
          created_at: string;
          used_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          creation_id?: string | null;
          type: CreationType;
          storage_path: string;
          thumbnail_path: string;
          image_url: string;
          thumbnail_url: string;
          mime_type: 'image/png' | 'image/jpeg' | 'image/webp';
          width: number;
          height: number;
          byte_length: number;
          status?: 'pending' | 'used' | 'deleted';
          used_at?: string | null;
        };
        Update: Partial<Database['public']['Tables']['uploads']['Insert']>;
      };
      likes: {
        Row: { id: string; user_id: string; creation_id: string; created_at: string };
        Insert: { id?: string; user_id: string; creation_id: string };
        Update: never;
      };
      favorites: {
        Row: { id: string; user_id: string; creation_id: string; created_at: string };
        Insert: { id?: string; user_id: string; creation_id: string };
        Update: never;
      };
      downloads: {
        Row: {
          id: string;
          idempotency_key: string;
          user_id: string | null;
          creation_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          idempotency_key: string;
          user_id?: string | null;
          creation_id: string;
        };
        Update: never;
      };
      reports: {
        Row: {
          id: string;
          reporter_id: string;
          creation_id: string;
          reason: ReportReason;
          description: string | null;
          status: ReportStatus;
          created_at: string;
          resolved_at: string | null;
        };
        Insert: {
          id?: string;
          reporter_id: string;
          creation_id: string;
          reason: ReportReason;
          description?: string | null;
        };
        Update: { status?: ReportStatus; resolved_at?: string | null };
      };
      moderation_logs: {
        Row: {
          id: string;
          admin_id: string;
          creation_id: string;
          action: string;
          reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          admin_id: string;
          creation_id: string;
          action: string;
          reason?: string | null;
        };
        Update: never;
      };
    };
    Views: {
      public_profiles: {
        Row: {
          id: string;
          username: string | null;
          display_name: string | null;
          avatar_url: string | null;
          bio: string | null;
          created_at: string;
        };
      };
    };
    Functions: {
      is_admin: { Args: Record<string, never>; Returns: boolean };
      record_download: {
        Args: { p_idempotency_key: string; p_creation_id: string };
        Returns: boolean;
      };
      resolve_report: {
        Args: { p_report_id: string; p_status: 'resolved' | 'dismissed'; p_note?: string | null };
        Returns: boolean;
      };
      moderate_creation: {
        Args: {
          p_creation_id: string;
          p_action: 'hide' | 'remove' | 'restore';
          p_reason: string;
        };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
  };
};
