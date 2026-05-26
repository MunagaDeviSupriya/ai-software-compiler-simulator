/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Application schema representation
export interface DbColumn {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'timestamp' | 'relation';
  isPrimary?: boolean;
  refTable?: string;
}

export interface DbTable {
  name: string;
  columns: DbColumn[];
}

export interface ApiEndpoint {
  id: string; // e.g., "get_contacts"
  path: string; // e.g., "/api/contacts"
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  description: string;
  requestBodyFields?: string[];
  responseFields: string[];
  requiredRole?: string;
  targetTable?: string; // Links API to DB
}

export interface UiComponent {
  id: string;
  type: 'navbar' | 'welcome' | 'form' | 'table' | 'chart' | 'card' | 'stats_grid';
  title: string;
  props: {
    fields?: string[]; // For forms or tables
    table_target?: string; // Linked DB table
    y_axis?: string; // For charts
    x_axis?: string; // For charts
    api_target?: string; // Linked API endpoint
    welcome_message?: string;
    description?: string;
    stats?: Array<{ label: string; value: string | number; change?: string }>;
  };
  actions?: Array<{
    trigger: string; // e.g., "submit", "click"
    api_target: string; // endpoint ID to call
  }>;
}

export interface UiPage {
  id: string;
  title: string;
  route: string;
  layout: 'default' | 'dashboard' | 'settings';
  components: UiComponent[];
}

export interface AuthPermission {
  role: string;
  resource: string; // e.g., "contacts" table or API endpoint
  action: 'READ' | 'WRITE' | 'DELETE' | 'ALL';
  allow: boolean;
}

export interface AppSchema {
  metadata: {
    name: string;
    description: string;
    roles: string[]; // e.g. ["Admin", "User", "Manager"]
    assumptions?: string[]; // Reasonable assumptions made
  };
  dbSchema: {
    tables: DbTable[];
  };
  apiSchema: {
    endpoints: ApiEndpoint[];
  };
  uiSchema: {
    pages: UiPage[];
  };
  authRules: {
    permissions: AuthPermission[];
  };
}

export interface PipelineStage {
  id: 'triage' | 'intent' | 'design' | 'generation' | 'validation' | 'refinement';
  name: string;
  status: 'idle' | 'running' | 'completed' | 'failed';
  output?: string; // Raw preview/logs
  latencyMs?: number;
}

export interface ValidationError {
  type: 'syntax' | 'missing_keys' | 'hallucination' | 'mismatch' | 'logical';
  severity: 'error' | 'warning';
  path: string; // e.g., "apiSchema.endpoints[0].targetTable"
  message: string;
  elementId?: string;
}

export interface RepairStep {
  originalValue: string;
  repairedValue: string;
  explanation: string;
}

export interface CompileResult {
  prompt: string;
  appSchema: AppSchema | null;
  stages: PipelineStage[];
  validationErrors: ValidationError[];
  repairsRun: RepairStep[];
  success: boolean;
  totalLatencyMs: number;
  costEstimate: number; // calculated from token estimation
  mode: 'fast' | 'thorough';
}

// For Benchmarks / Evaluation
export interface BenchmarkItem {
  id: string;
  name: string;
  prompt: string;
  category: 'standard' | 'vague' | 'conflicting' | 'incomplete';
  expectedEntities: string[];
}

export interface EvaluationMetrics {
  successRate: number;
  avgLatencyMs: number;
  totalRuns: number;
  repairsRequiredCount: number;
  averageWarnings: number;
  averageErrors: number;
}
