/**
 * Conduct/Discipline API client
 */

import { api, type ApiFetchOptions } from './api';

export interface ConductRecord {
  id: string;
  studentId: string;
  studentName?: string;
  // NOTE: these mirror the API's actual field names (formatConductRecordResponse):
  // `type` (the sanction), `description`, `date`. Earlier the client read
  // `incidentType/incidentDescription/incidentDate`, which don't exist on the
  // payload — so the sanction, description and date rendered blank / "—".
  type: 'WARNING' | 'DETENTION' | 'SUSPENSION' | 'PRAISE';
  description: string;
  date: string;
  reportedBy?: string;
  severity: number; // 1 = Minor, 2 = Moderate, 3 = Major
  incidentStatus: 'ACTIVE' | 'RESOLVED' | 'DISMISSED';
  actionTaken?: string;
  resolutionNotes?: string;
  resolvedAt?: string;
  createdAt: string;
}

export interface ConductRecordsResponse {
  data?: ConductRecord[];
  items?: ConductRecord[];
  total: number;
  page: number;
  limit: number;
}

export interface ConductStats {
  totalRecords: number;
  activeIncidents: number;
  resolvedIncidents: number;
  totalWarnings: number;
  totalDetentions: number;
  totalSuspensions: number;
  averagePointsDeducted: number;
}

export async function getConductRecords(
  page = 1,
  limit = 50,
  status?: string,
  opts?: ApiFetchOptions,
): Promise<ConductRecordsResponse> {
  const response = await api.get<ConductRecord[]>('/conduct/records', {
    page,
    limit,
    status,
  }, opts);
  // Normalize response to items format
  return {
    items: response.data || [],
    total: response.total || 0,
    page: response.page || 1,
    limit: response.limit || 50,
  };
}

export async function getConductStats(): Promise<ConductStats> {
  const response = await api.get<ConductStats>('/conduct/stats/overview');
  return response.data;
}

export async function createConductRecord(data: Partial<ConductRecord>): Promise<ConductRecord> {
  const response = await api.post<ConductRecord>('/conduct/records', data);
  return response.data;
}

export async function resolveConductRecord(
  id: string,
  resolutionNotes: string,
  actionTaken?: string,
): Promise<ConductRecord> {
  const response = await api.put<ConductRecord>(`/conduct/records/${id}/resolve`, {
    resolutionNotes,
    actionTaken: actionTaken || undefined,
  });
  return response.data;
}
