import {
  Ambulance,
  BookingDetails,
  BookingStatus,
  DailySummary,
  NewBookingPayload,
  PaginatedBookingsResponse,
  Priority,
} from "../types/dispatch";

const BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.toString().replace(/\/$/, "") ||
  "http://localhost:3000";

interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: Array<{ field?: string; message?: string }>;
  };
}

async function parseJson<T>(res: Response): Promise<T> {
  const payload = (await res.json().catch(() => null)) as T | ApiErrorPayload | null;
  if (!res.ok) {
    const errObj = (payload as ApiErrorPayload | null)?.error;
    const detailMsg = errObj?.details?.[0]?.message;
    const message =
      errObj?.message ||
      detailMsg ||
      `Request failed with status ${res.status}`;
    throw new Error(message);
  }
  return payload as T;
}

export const dispatchApi = {
  async listBookings(params?: {
    statuses?: BookingStatus[];
    priority?: Priority;
    page?: number;
    limit?: number;
  }): Promise<PaginatedBookingsResponse> {
    const query = new URLSearchParams();
    if (params?.statuses && params.statuses.length > 0) {
      query.set("status", params.statuses.join(","));
    }
    if (params?.priority) {
      query.set("priority", params.priority);
    }
    query.set("page", String(params?.page ?? 1));
    query.set("limit", String(params?.limit ?? 50));

    const res = await fetch(`${BASE_URL}/api/bookings?${query.toString()}`);
    return parseJson<PaginatedBookingsResponse>(res);
  },

  async getBookingDetails(id: number): Promise<BookingDetails> {
    const res = await fetch(`${BASE_URL}/api/bookings/${id}`);
    return parseJson<BookingDetails>(res);
  },

  async createBooking(payload: NewBookingPayload): Promise<BookingDetails> {
    const res = await fetch(`${BASE_URL}/api/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return parseJson<BookingDetails>(res);
  },

  async assignAmbulance(id: number): Promise<BookingDetails> {
    const res = await fetch(`${BASE_URL}/api/bookings/${id}/assign`, {
      method: "POST",
    });
    return parseJson<BookingDetails>(res);
  },

  async changeStatus(id: number, status: BookingStatus): Promise<BookingDetails> {
    const res = await fetch(`${BASE_URL}/api/bookings/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    return parseJson<BookingDetails>(res);
  },

  async listAmbulances(): Promise<Ambulance[]> {
    const res = await fetch(`${BASE_URL}/api/ambulances`);
    const payload = await parseJson<{ data: Ambulance[] }>(res);
    return payload.data;
  },

  async getDailySummary(date?: string): Promise<DailySummary> {
    const query = new URLSearchParams();
    if (date) query.set("date", date);
    const suffix = query.toString() ? `?${query.toString()}` : "";
    const res = await fetch(`${BASE_URL}/api/bookings/summary/daily${suffix}`);
    return parseJson<DailySummary>(res);
  },
};
