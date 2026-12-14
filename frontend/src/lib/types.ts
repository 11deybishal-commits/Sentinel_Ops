export interface User {
  id: string;
  email: string;
  full_name: string | null;
  is_active: boolean;
  is_superuser: boolean;
  created_at: string;
  updated_at: string;
}

export type IncidentSeverity = "critical" | "high" | "medium" | "low";
export type IncidentStatus = "open" | "investigating" | "resolved" | "closed";
export type EnvironmentFilter = "ALL" | "PROD" | "STAGE" | "DEV";

export interface Incident {
  id: string;
  title: string;
  description: string | null;
  status: IncidentStatus;
  severity: IncidentSeverity;
  service: string;
  environment: string;
  assigned_to: string | null;
  confidence_score: number | null;
  ai_analysis: string | null;
  created_at: string;
  updated_at: string;
}

export interface IncidentStats {
  total: number;
  open: number;
  investigating: number;
  resolved: number;
  closed: number;
  critical: number;
  active_critical: number;
  analyzed_count: number;
  ai_coverage: number;
  avg_confidence: number;
  fleet_uptime: number;
  mttr_minutes: number;
  by_severity: Record<IncidentSeverity, number>;
  by_status: Record<IncidentStatus, number>;
  trend: {
    date: string;
    iso: string;
    total: number;
    critical: number;
    resolved: number;
  }[];
  service_health: ServiceHealthItem[];
  recent: {
    id: string;
    title: string;
    service: string;
    severity: IncidentSeverity;
    status: IncidentStatus;
    environment: string;
    confidence_score: number | null;
    has_analysis: boolean;
    created_at: string;
    updated_at: string;
  }[];
  ai_engine: {
    provider: string;
    model: string;
    configured: boolean;
  };
}

export interface ServiceHealthItem {
  service: string;
  health: "healthy" | "watch" | "degraded" | "critical";
  uptime: number;
  total_incidents: number;
  active_incidents: number;
  critical_count: number;
  latest_status: string;
  latest_title: string;
}

export interface KnowledgeDocument {
  id: string;
  title: string;
  category: "runbook" | "sop" | "postmortem" | "log";
  service: string;
  content: string;
  filename: string | null;
  size_bytes: number;
  chunk_count: number;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeSearchResult {
  doc_id: string;
  title: string;
  category: string;
  service: string;
  snippet: string;
  score: number;
}

export interface CopilotResponse {
  answer: string;
  sources: {
    doc_id: string;
    title: string;
    type: string;
    service: string;
    score: number;
  }[];
  model: string;
}

export interface SystemStatus {
  api_version: string;
  database: { engine: string; status: string };
  ai_engine: { provider: string; model: string; configured: boolean };
  vector_index: { engine: string; documents: number; chunks: number; status: string };
  counts: { incidents: number; knowledge_docs: number };
}
