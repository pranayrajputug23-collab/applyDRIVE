/**
 * Replace this empty schema with Supabase-generated types when the database
 * schema is created. Keeping the client typed now avoids untyped client use.
 */
export type Database = {
  public: {
    Tables: Record<string, never>;
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
