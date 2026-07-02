/**
 * Subject combinations API client (Advanced Level streams, e.g. MPC, PCB, MEG).
 */

import { api } from "./api";

export interface Combination {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  subjectIds: string[];
  isActive: boolean;
}

export interface NewCombination {
  name: string;
  code: string;
  description?: string;
  subjectIds?: string[];
}

export async function getCombinations(): Promise<Combination[]> {
  const res = await api.get<Combination[]>("/combinations");
  return (res.data as unknown as Combination[]) ?? [];
}

export async function createCombination(dto: NewCombination): Promise<Combination> {
  const res = await api.post<Combination>("/combinations", dto);
  return res.data;
}
