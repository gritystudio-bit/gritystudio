import { describe, expect, it } from 'vitest';
import { aggregateCostsByClient, calculateProjectSummary } from './projectMetrics';
import type {
  ClientRecord,
  ProjectCostRecord,
  ProjectRecord,
  ProjectTaskRecord,
} from '../types/domain';

const baseProject: ProjectRecord = {
  id: 'prj-1',
  code: 'PRJ-2026-001',
  client_id: 'cli-1',
  proposal_id: null,
  contract_id: null,
  service_line: 'dev_saas',
  name: 'Portal Unica',
  description: '',
  status: 'active',
  start_date: '2026-01-01',
  due_date: '2026-03-01',
  budget_revenue: 20000,
  budget_cost: 12000,
  budget_hours: 100,
  default_hourly_cost: 100,
  manager_name: 'Gabriel',
  notes: '',
  share_token: null,
  share_enabled: false,
  share_updated_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const baseTasks: ProjectTaskRecord[] = [
  {
    id: 'task-1',
    project_id: 'prj-1',
    client_id: 'cli-1',
    phase: 'Fase 1',
    title: 'Setup Banco',
    description: '',
    status: 'done',
    priority: 'high',
    position: 0,
    assignee_name: 'Gabriel',
    start_date: '2026-01-01',
    due_date: '2026-01-10',
    estimated_hours: 20,
    actual_hours: 18,
    progress_pct: 100,
    is_milestone: false,
    dependency_ids: [],
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'task-2',
    project_id: 'prj-1',
    client_id: 'cli-1',
    phase: 'Fase 2',
    title: 'API Pedidos',
    description: '',
    status: 'in_progress',
    priority: 'urgent',
    position: 0,
    assignee_name: 'Lucas',
    start_date: '2026-01-11',
    due_date: '2026-01-20',
    estimated_hours: 30,
    actual_hours: 22,
    progress_pct: 60,
    is_milestone: false,
    dependency_ids: ['task-1'],
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
];

const baseCosts: ProjectCostRecord[] = [
  {
    id: 'cost-1',
    project_id: 'prj-1',
    client_id: 'cli-1',
    task_id: null,
    cost_type: 'actual',
    category: 'infra',
    description: 'Cloudflare + Supabase Pro',
    quantity: 2,
    unit_cost: 250,
    total_cost: 500,
    incurred_date: '2026-01-15',
    is_billable: true,
    notes: '',
    created_at: '2026-01-15T00:00:00Z',
    updated_at: '2026-01-15T00:00:00Z',
  },
];

describe('projectMetrics', () => {
  it('calculates hybrid actual cost (labor hours + manual expenses) and real margin', () => {
    const summary = calculateProjectSummary(baseProject, baseTasks, baseCosts, '2026-01-25');

    // 40h realizadas * R$ 100 = R$ 4.000 + R$ 500 de infra = R$ 4.500
    expect(summary.actualHours).toBe(40);
    expect(summary.laborActualCost).toBe(4000);
    expect(summary.actualManualCost).toBe(500);
    expect(summary.totalActualCost).toBe(4500);
    expect(summary.realProfit).toBe(15500);
    expect(summary.realMarginPct).toBe(77.5);
    expect(summary.completedTasks).toBe(1);
    expect(summary.overdueTasks).toBe(1);
  });

  it('aggregates project costs per client', () => {
    const clients: ClientRecord[] = [
      {
        id: 'cli-1',
        name: 'Unica Import',
        legal_name: 'Unica Import LTDA',
        document: '',
        address: '',
        legal_representative: '',
        representative_cpf: '',
        contact_email: '',
        contact_phone: '',
        segment: 'Comércio e varejo',
        notes: '',
        status: 'active',
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      },
    ];

    const grouped = aggregateCostsByClient(clients, [baseProject], baseTasks, baseCosts, '2026-01-25');
    expect(grouped).toHaveLength(1);
    expect(grouped[0]?.clientName).toBe('Unica Import');
    expect(grouped[0]?.totalActualCost).toBe(4500);
    expect(grouped[0]?.overdueTasks).toBe(1);
  });
});
