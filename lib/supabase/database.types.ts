export type Database = {
  public: {
    Tables: {
      applications: {
        Row: {
          id: string;
          user_id: string;
          company: string;
          job_title: string;
          location: string | null;
          salary: string | null;
          status: string;
          job_url: string | null;
          job_description: string | null;
          notes: string | null;
          applied_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          company: string;
          job_title: string;
          location?: string | null;
          salary?: string | null;
          status?: string;
          job_url?: string | null;
          job_description?: string | null;
          notes?: string | null;
          applied_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          company?: string;
          job_title?: string;
          location?: string | null;
          salary?: string | null;
          status?: string;
          job_url?: string | null;
          job_description?: string | null;
          notes?: string | null;
          applied_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
