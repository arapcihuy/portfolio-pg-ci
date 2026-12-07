export const STATUSES = ["applied", "screening", "interview", "offer", "rejected"] as const;

export type Status = (typeof STATUSES)[number];

export type Application = {
  id: number;
  company: string;
  role: string;
  status: Status;
  applied_at: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export const STATUS_LABELS: Record<Status, string> = {
  applied: "Applied",
  screening: "Screening",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
};
