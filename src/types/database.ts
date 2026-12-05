export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string;
          actor_email: string;
          actor_id: string | null;
          created_at: string;
          entity_id: string;
          entity_type: string;
          id: string;
          metadata: Json;
          summary: string;
        };
        Insert: {
          action: string;
          actor_email?: string;
          actor_id?: string | null;
          created_at?: string;
          entity_id: string;
          entity_type: string;
          id?: string;
          metadata?: Json;
          summary: string;
        };
        Update: {
          action?: string;
          actor_email?: string;
          actor_id?: string | null;
          created_at?: string;
          entity_id?: string;
          entity_type?: string;
          id?: string;
          metadata?: Json;
          summary: string;
        };
        Relationships: [];
      };
      clients: {
        Row: {
          address: string;
          contact_email: string;
          contact_phone: string;
          created_at: string;
          created_by: string | null;
          document: string;
          id: string;
          legal_name: string;
          legal_representative: string;
          name: string;
          notes: string;
          representative_cpf: string;
          segment: string;
          status: string;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          address?: string;
          contact_email?: string;
          contact_phone?: string;
          created_at?: string;
          created_by?: string | null;
          document?: string;
          id?: string;
          legal_name: string;
          legal_representative?: string;
          name: string;
          notes?: string;
          representative_cpf?: string;
          segment?: string;
          status?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          address?: string;
          contact_email?: string;
          contact_phone?: string;
          created_at?: string;
          created_by?: string | null;
          document?: string;
          id?: string;
          legal_name?: string;
          legal_representative?: string;
          name?: string;
          notes?: string;
          representative_cpf?: string;
          segment?: string;
          status?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      company_settings: {
        Row: {
          address: string;
          contact_email: string;
          created_at: string;
          default_foro: string;
          document: string;
          id: string;
          legal_name: string;
          legal_representative: string;
          slug: string;
          tagline: string;
          trade_name: string;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          address?: string;
          contact_email?: string;
          created_at?: string;
          default_foro?: string;
          document?: string;
          id?: string;
          legal_name: string;
          legal_representative?: string;
          slug?: string;
          tagline?: string;
          trade_name: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          address?: string;
          contact_email?: string;
          created_at?: string;
          default_foro?: string;
          document?: string;
          id?: string;
          legal_name?: string;
          legal_representative?: string;
          slug?: string;
          tagline?: string;
          trade_name?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      contracts: {
        Row: {
          client_id: string;
          code: string;
          contract_date: string;
          created_at: string;
          created_by: string | null;
          custom_notes: string;
          due_day: number;
          exclusions_text: string;
          foro: string;
          hourly_extra_rate: number;
          id: string;
          proposal_id: string;
          rendered_clauses: Json;
          scope_summary: string;
          status: string;
          updated_at: string;
          updated_by: string | null;
          warranty_days: number;
        };
        Insert: {
          client_id: string;
          code: string;
          contract_date?: string;
          created_at?: string;
          created_by?: string | null;
          custom_notes?: string;
          due_day?: number;
          exclusions_text?: string;
          foro?: string;
          hourly_extra_rate?: number;
          id?: string;
          proposal_id: string;
          rendered_clauses?: Json;
          scope_summary?: string;
          status?: string;
          updated_at?: string;
          updated_by?: string | null;
          warranty_days?: number;
        };
        Update: {
          client_id?: string;
          code?: string;
          contract_date?: string;
          created_at?: string;
          created_by?: string | null;
          custom_notes?: string;
          due_day?: number;
          exclusions_text?: string;
          foro?: string;
          hourly_extra_rate?: number;
          id?: string;
          proposal_id?: string;
          rendered_clauses?: Json;
          scope_summary?: string;
          status?: string;
          updated_at?: string;
          updated_by?: string | null;
          warranty_days?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'contracts_client_id_fkey';
            columns: ['client_id'];
            isOneToOne: false;
            referencedRelation: 'clients';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'contracts_proposal_id_fkey';
            columns: ['proposal_id'];
            isOneToOne: false;
            referencedRelation: 'proposals';
            referencedColumns: ['id'];
          },
        ];
      };
      proposals: {
        Row: {
          base_monthly_cost: number;
          base_setup_cost: number;
          client_id: string;
          code: string;
          complexity_factor: number;
          created_at: string;
          created_by: string | null;
          delivery_weeks: number;
          extra_dev_hours: number;
          fidelity_months: number;
          final_setup_price: number;
          hourly_rate: number;
          id: string;
          infra_cost: number;
          installments: number;
          ip_model: string;
          ltv_total: number;
          monthly_price: number;
          net_profit: number;
          notes: string;
          payment_milestones: Json;
          profit_margin: number;
          real_net_margin: number;
          scope_items: Json;
          segment: string;
          selected_module_codes: string[];
          service_line: string;
          setup_discount_pct: number;
          status: string;
          support_hours: number;
          tax_rate: number;
          title: string;
          total_dev_hours: number;
          updated_at: string;
          updated_by: string | null;
          users_count: number;
          validity_days: number;
        };
        Insert: {
          base_monthly_cost?: number;
          base_setup_cost?: number;
          client_id: string;
          code: string;
          complexity_factor?: number;
          created_at?: string;
          created_by?: string | null;
          delivery_weeks?: number;
          extra_dev_hours?: number;
          fidelity_months?: number;
          final_setup_price?: number;
          hourly_rate?: number;
          id?: string;
          infra_cost?: number;
          installments?: number;
          ip_model?: string;
          ltv_total?: number;
          monthly_price?: number;
          net_profit?: number;
          notes?: string;
          payment_milestones?: Json;
          profit_margin?: number;
          real_net_margin?: number;
          scope_items?: Json;
          segment?: string;
          selected_module_codes?: string[];
          service_line?: string;
          setup_discount_pct?: number;
          status?: string;
          support_hours?: number;
          tax_rate?: number;
          title: string;
          total_dev_hours?: number;
          updated_at?: string;
          updated_by?: string | null;
          users_count?: number;
          validity_days?: number;
        };
        Update: {
          base_monthly_cost?: number;
          base_setup_cost?: number;
          client_id?: string;
          code?: string;
          complexity_factor?: number;
          created_at?: string;
          created_by?: string | null;
          delivery_weeks?: number;
          extra_dev_hours?: number;
          fidelity_months?: number;
          final_setup_price?: number;
          hourly_rate?: number;
          id?: string;
          infra_cost?: number;
          installments?: number;
          ip_model?: string;
          ltv_total?: number;
          monthly_price?: number;
          net_profit?: number;
          notes?: string;
          payment_milestones?: Json;
          profit_margin?: number;
          real_net_margin?: number;
          scope_items?: Json;
          segment?: string;
          selected_module_codes?: string[];
          service_line?: string;
          setup_discount_pct?: number;
          status?: string;
          support_hours?: number;
          tax_rate?: number;
          title?: string;
          total_dev_hours?: number;
          updated_at?: string;
          updated_by?: string | null;
          users_count?: number;
          validity_days?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'proposals_client_id_fkey';
            columns: ['client_id'];
            isOneToOne: false;
            referencedRelation: 'clients';
            referencedColumns: ['id'];
          },
        ];
      };
      segments: {
        Row: {
          created_at: string;
          created_by: string | null;
          description: string;
          id: string;
          is_active: boolean;
          name: string;
          sort_order: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          description?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          description?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_client_access: {
        Row: {
          client_id: string;
          created_at: string;
          granted_by: string | null;
          id: string;
          user_id: string;
        };
        Insert: {
          client_id: string;
          created_at?: string;
          granted_by?: string | null;
          id?: string;
          user_id: string;
        };
        Update: {
          client_id?: string;
          created_at?: string;
          granted_by?: string | null;
          id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'user_client_access_client_id_fkey';
            columns: ['client_id'];
            isOneToOne: false;
            referencedRelation: 'clients';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'user_client_access_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'user_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      user_invitations: {
        Row: {
          accepted_at: string | null;
          allowed_client_ids: string[];
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          invited_by: string | null;
          invited_by_email: string;
          role: string;
          status: string;
          updated_at: string;
        };
        Insert: {
          accepted_at?: string | null;
          allowed_client_ids?: string[];
          created_at?: string;
          email: string;
          full_name?: string;
          id?: string;
          invited_by?: string | null;
          invited_by_email?: string;
          role?: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          accepted_at?: string | null;
          allowed_client_ids?: string[];
          created_at?: string;
          email?: string;
          full_name?: string;
          id?: string;
          invited_by?: string | null;
          invited_by_email?: string;
          role?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_profiles: {
        Row: {
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          role: string;
          status: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          email: string;
          full_name?: string;
          id: string;
          role?: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          full_name?: string;
          id?: string;
          role?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
