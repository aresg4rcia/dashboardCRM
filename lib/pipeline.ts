/**
 * Definisi tahap pipeline yang aman dipakai di client maupun server.
 */

export const LEAD_STAGES = [
  "Lead",
  "Qualified",
  "Proposal",
  "Negotiation",
  "Won",
  "Lost",
] as const;

export type LeadStage = (typeof LEAD_STAGES)[number];

export function isLeadStage(value: string): value is LeadStage {
  return (LEAD_STAGES as readonly string[]).includes(value);
}

/** Lead aktif tanpa aktivitas lebih dari 7 hari memakai created_at sebagai proxy. */
export const STAGNANT_DAYS = 7;

export interface PipelineLead {
  id: string;
  stage: LeadStage;
  value: number;
  channel_name: string;
  owner_name: string;
  created_at: string;
  closed_at: string | null;
  age_days: number;
  is_stagnant: boolean;
}

export interface PipelineOption {
  id: string;
  name: string;
}
