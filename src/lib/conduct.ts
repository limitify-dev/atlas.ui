/**
 * Conduct/Discipline API client
 */

import { api } from './api';

export interface ConductRecord {
  id: string;
  studentId: string;
  studentName: string;
  incidentType: 'WARNING' | 'DETENTION' | 'SUSPENSION' | 'OTHER';
  incidentDescription: string;
  incidentDate: string;
  reportedBy?: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  incidentStatus: 'ACTIVE' | 'RESOLVED' | 'DISMISSED';
  action?: string;
  resolutionDate?: string;
  notes?: string;
  createdAt: string;
}

export interface ConductRecordsResponse {
  items: ConductRecord[];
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
): Promise<ConductRecordsResponse> {
  const response = await api.get<ConductRecordsResponse>('/conduct/records', {
    page,
    limit,
    status,
  });
  return response.data;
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
  resolution: string,
): Promise<ConductRecord> {
  const response = await api.put<ConductRecord>(`/conduct/records/${id}/resolve`, {
    resolution,
  });
  return response.data;
}
