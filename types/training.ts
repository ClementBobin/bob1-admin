import type { PageParams } from "./query";

export type TrainingSessionDto = {
  id: string;
  seriesId: string | null;
  teamId: string;
  teamName: string | null;
  title: string;
  startsAtUtc: string;
  endsAtUtc: string;
  venueId: string | null;
  location: string;
  capacity: number | null;
  confirmedCount: number;
  pendingCount: number;
  notes: string | null;
  status: "Scheduled" | "Cancelled";
  cancelReason: string | null;
};

export type PendingRegistrationDto = {
  registrationId: string;
  sessionId: string;
  teamId: string;
  teamName: string | null;
  title: string;
  startsAtUtc: string;
  userId: string;
  playerName: string;
  requestedAtUtc: string;
};

export type TrainingRegistrationDto = {
  id: string;
  userId: string;
  playerName: string;
  status: "Pending" | "Confirmed" | "Declined" | "Cancelled";
  requestedAtUtc: string;
  decidedAtUtc: string | null;
};

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

/** A training period: the weekdays between two dates, at a time and a place. One session per matching day. */
export type TrainingSeriesInput = {
  teamId: string;
  title: string;
  venueId?: string | null;
  location?: string | null;
  firstDate: string; // yyyy-MM-dd
  lastDate: string;
  days: Weekday[];
  startTime: string; // HH:mm:ss
  durationMinutes: number;
  capacity?: number | null;
  notes?: string | null;
};

export type TrainingQuery = PageParams & { teamId?: string; from?: string; to?: string; includeCancelled?: boolean };
