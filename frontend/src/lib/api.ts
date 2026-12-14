import type {
  CopilotResponse,
  Incident,
  IncidentSeverity,
  IncidentStats,
  IncidentStatus,
  KnowledgeDocument,
  KnowledgeSearchResult,
  SystemStatus,
  User,
} from "./types";

const API_BASE = "/api/v1";
const TOKEN_KEY = "sentinelops_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_KEY);
}

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);

  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (!(init.body instanceof FormData) && !(init.body instanceof URLSearchParams) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) {
        detail = typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail);
      }
    } catch {
      // keep default message
    }
    throw new ApiError(detail, res.status);
  }

  return res.json() as Promise<T>;
}

export const api = {
  // Auth
  async login(email: string, password: string): Promise<{ access_token: string; token_type: string }> {
    const body = new URLSearchParams();
    body.set("username", email.trim());
    body.set("password", password);
    return request("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
  },

  async register(payload: { email: string; password: string; full_name: string }): Promise<User> {
    return request("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async me(): Promise<User> {
    return request("/auth/me");
  },

  async updateMe(payload: { full_name: string }): Promise<User> {
    return request("/auth/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  async changePassword(payload: { current_password: string; new_password: string }): Promise<{ message: string }> {
    return request("/auth/change-password", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async systemStatus(): Promise<SystemStatus> {
    return request("/auth/system-status");
  },

  // Incidents
  async listIncidents(params?: {
    status?: string;
    severity?: string;
    service?: string;
    environment?: string;
    search?: string;
  }): Promise<Incident[]> {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== "all") qs.set("status", params.status);
    if (params?.severity && params.severity !== "all") qs.set("severity", params.severity);
    if (params?.service && params.service !== "all") qs.set("service", params.service);
    if (params?.environment && params.environment !== "ALL") qs.set("environment", params.environment);
    if (params?.search?.trim()) qs.set("search", params.search.trim());
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request(`/incidents/${suffix}`);
  },

  async getIncident(id: string): Promise<Incident> {
    return request(`/incidents/${id}`);
  },

  async createIncident(payload: {
    title: string;
    description: string;
    severity: IncidentSeverity;
    service: string;
    environment: string;
    assigned_to?: string;
  }): Promise<Incident> {
    return request("/incidents/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async updateIncident(
    id: string,
    payload: Partial<{
      title: string;
      description: string;
      status: IncidentStatus;
      severity: IncidentSeverity;
      service: string;
      environment: string;
      assigned_to: string;
    }>
  ): Promise<Incident> {
    return request(`/incidents/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  async deleteIncident(id: string): Promise<{ status: string }> {
    return request(`/incidents/${id}`, { method: "DELETE" });
  },

  async reanalyzeIncident(id: string): Promise<Incident> {
    return request(`/incidents/${id}/analyze`, { method: "POST" });
  },

  async stats(environment?: string): Promise<IncidentStats> {
    const qs = environment && environment !== "ALL" ? `?environment=${encodeURIComponent(environment)}` : "";
    return request(`/incidents/stats${qs}`);
  },

  async copilot(payload: { query: string; service?: string; environment?: string }): Promise<CopilotResponse> {
    return request("/incidents/copilot", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  // Knowledge Base
  async listKnowledge(params?: { category?: string; search?: string }): Promise<KnowledgeDocument[]> {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== "all") qs.set("category", params.category);
    if (params?.search?.trim()) qs.set("search", params.search.trim());
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request(`/knowledge/${suffix}`);
  },

  async createKnowledge(payload: {
    title: string;
    category: string;
    service: string;
    content: string;
  }): Promise<KnowledgeDocument> {
    return request("/knowledge/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async uploadKnowledge(formData: FormData): Promise<KnowledgeDocument> {
    return request("/knowledge/upload", {
      method: "POST",
      body: formData,
    });
  },

  async searchKnowledge(query: string): Promise<KnowledgeSearchResult[]> {
    return request(`/knowledge/search?q=${encodeURIComponent(query)}&limit=6`);
  },

  async deleteKnowledge(id: string): Promise<{ status: string }> {
    return request(`/knowledge/${id}`, { method: "DELETE" });
  },
};
