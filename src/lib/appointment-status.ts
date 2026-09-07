export const APPOINTMENT_STATUS = {
  scheduled: "scheduled",
  canceled: "canceled",
} as const;

export type AppointmentStatus =
  (typeof APPOINTMENT_STATUS)[keyof typeof APPOINTMENT_STATUS];

export type AppointmentListFilter = AppointmentStatus;
