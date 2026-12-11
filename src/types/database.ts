import type { CommercialTables, Json } from './databaseCommercialTables';
import type { ProjectTables } from './databaseProjectTables';

export type { Json };

export type Database = {
  public: {
    Tables: CommercialTables & ProjectTables;
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
