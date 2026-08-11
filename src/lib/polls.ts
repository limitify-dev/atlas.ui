import { api } from "./api";

export interface PollOption {
  id: string;
  label: string;
  order: number;
  votes: number;
}

export interface Poll {
  id: string;
  question: string;
  audience: string;
  status: "ACTIVE" | "CLOSED" | "DRAFT";
  allowMultiple: boolean;
  publishedAt: string;
  expiresAt?: string | null;
  options: PollOption[];
  totalVotes: number;
}

export interface NewPoll {
  question: string;
  options: string[];
  audience?: string;
  allowMultiple?: boolean;
  expiresAt?: string;
  status?: "ACTIVE" | "DRAFT";
}

export async function getPolls(params?: {
  status?: string;
  audience?: string;
}): Promise<Poll[]> {
  const res = await api.get<Poll[]>("/polls", params as Record<string, string>);
  return res.data ?? [];
}

export async function createPoll(poll: NewPoll): Promise<Poll> {
  const res = await api.post<Poll>("/polls", poll);
  return res.data;
}

export async function closePoll(id: string): Promise<void> {
  await api.patch(`/polls/${id}/close`, {});
}

export async function deletePoll(id: string): Promise<void> {
  await api.delete(`/polls/${id}`);
}
