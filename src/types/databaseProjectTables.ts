type TableShape<
  Row extends Record<string, unknown>,
  OptionalOnInsert extends keyof Row,
> = {
  Row: Row;
  Insert: Omit<Row, OptionalOnInsert> & Partial<Pick<Row, OptionalOnInsert>>;
  Update: Partial<Row>;
  Relationships: [];
};

export type ProjectTables = {
  projects: TableShape<
    {
      id: string;
      code: string;
      client_id: string;
      proposal_id: string | null;
      contract_id: string | null;
      service_line: string;
      name: string;
      description: string;
      status: string;
      start_date: string;
      due_date: string;
      budget_revenue: number;
      budget_cost: number;
      budget_hours: number;
      default_hourly_cost: number;
      manager_name: string;
      notes: string;
      share_token: string | null;
      share_enabled: boolean;
      share_updated_at: string | null;
      created_by: string | null;
      created_at: string;
      updated_at: string;
    },
    | 'id'
    | 'proposal_id'
    | 'contract_id'
    | 'service_line'
    | 'description'
    | 'status'
    | 'start_date'
    | 'due_date'
    | 'budget_revenue'
    | 'budget_cost'
    | 'budget_hours'
    | 'default_hourly_cost'
    | 'manager_name'
    | 'notes'
    | 'share_token'
    | 'share_enabled'
    | 'share_updated_at'
    | 'created_by'
    | 'created_at'
    | 'updated_at'
  >;
  project_tasks: TableShape<
    {
      id: string;
      project_id: string;
      client_id: string;
      phase: string;
      title: string;
      description: string;
      status: string;
      priority: string;
      position: number;
      assignee_name: string;
      start_date: string;
      due_date: string;
      estimated_hours: number;
      actual_hours: number;
      progress_pct: number;
      is_milestone: boolean;
      dependency_ids: string[];
      created_by: string | null;
      created_at: string;
      updated_at: string;
    },
    | 'id'
    | 'phase'
    | 'description'
    | 'status'
    | 'priority'
    | 'position'
    | 'assignee_name'
    | 'start_date'
    | 'due_date'
    | 'estimated_hours'
    | 'actual_hours'
    | 'progress_pct'
    | 'is_milestone'
    | 'dependency_ids'
    | 'created_by'
    | 'created_at'
    | 'updated_at'
  >;
  project_costs: TableShape<
    {
      id: string;
      project_id: string;
      client_id: string;
      task_id: string | null;
      cost_type: string;
      category: string;
      description: string;
      quantity: number;
      unit_cost: number;
      total_cost: number;
      incurred_date: string;
      is_billable: boolean;
      notes: string;
      created_by: string | null;
      created_at: string;
      updated_at: string;
    },
    | 'id'
    | 'task_id'
    | 'cost_type'
    | 'category'
    | 'quantity'
    | 'unit_cost'
    | 'total_cost'
    | 'incurred_date'
    | 'is_billable'
    | 'notes'
    | 'created_by'
    | 'created_at'
    | 'updated_at'
  >;
};
