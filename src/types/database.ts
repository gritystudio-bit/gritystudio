import type { CommercialTables, Json } from './databaseCommercialTables';
import type { ProjectTables } from './databaseProjectTables';

export type { Json };

export type Database = {
  public: {
    Tables: CommercialTables & ProjectTables;
    Views: Record<string, never>;
    Functions: {
      get_shared_project_portal: {
        Args: { p_token: string };
        Returns: Json | null;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
