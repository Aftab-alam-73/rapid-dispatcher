import React from "react";
import { Booking, BookingStatus, Priority } from "../types/dispatch";
import { canCancel, formatStatusLabel, getNextStatus } from "../utils/bookingFlow";

interface DispatchBoardProps {
  bookings: Booking[];
  busyBookingId: number | null;
  statusFilter: BookingStatus | "active" | "all";
  priorityFilter: Priority | "all";
  onStatusFilterChange: (val: BookingStatus | "active" | "all") => void;
  onPriorityFilterChange: (val: Priority | "all") => void;
  onAssign: (bookingId: number) => Promise<void>;
  onAdvance: (bookingId: number, nextStatus: BookingStatus) => Promise<void>;
  onCancel: (bookingId: number) => Promise<void>;
  onInspect: (bookingId: number) => Promise<void>;
}

const PRIORITY_RANK: Record<Priority, number> = {
  critical: 0,
  urgent: 1,
  normal: 2,
};

const PRIORITY_BADGE: Record<Priority, string> = {
  critical: "bg-red-500/20 text-red-300 border-red-700",
  urgent: "bg-amber-500/20 text-amber-300 border-amber-700",
  normal: "bg-sky-500/20 text-sky-300 border-sky-700",
};

const STATUS_STYLE: Record<BookingStatus, string> = {
  requested: "bg-purple-950/80 border-purple-700/80 text-purple-200",
  assigned: "bg-blue-950/80 border-blue-700/80 text-blue-200",
  en_route: "bg-cyan-950/80 border-cyan-700/80 text-cyan-200",
  at_pickup: "bg-indigo-950/80 border-indigo-700/80 text-indigo-200",
  to_hospital: "bg-teal-950/80 border-teal-700/80 text-teal-200",
  completed: "bg-emerald-950/70 border-emerald-800/70 text-emerald-300",
  cancelled: "bg-slate-900 border-slate-700 text-slate-400",
};

const CARD_ACCENT: Record<BookingStatus, string> = {
  requested: "border-l-4 border-l-purple-500",
  assigned: "border-l-4 border-l-blue-500",
  en_route: "border-l-4 border-l-cyan-500",
  at_pickup: "border-l-4 border-l-indigo-500",
  to_hospital: "border-l-4 border-l-teal-500",
  completed: "border-l-4 border-l-emerald-500 opacity-85",
  cancelled: "border-l-4 border-l-slate-600 opacity-75",
};

export const DispatchBoard: React.FC<DispatchBoardProps> = ({
  bookings,
  busyBookingId,
  statusFilter,
  priorityFilter,
  onStatusFilterChange,
  onPriorityFilterChange,
  onAssign,
  onAdvance,
  onCancel,
  onInspect,
}) => {
  const sortedBookings = [...bookings].sort((a, b) => {
    const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (pDiff !== 0) return pDiff;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-white">
            Dispatch Board ({sortedBookings.length})
          </h2>
          <p className="text-xs text-slate-400">
            Critical bookings pinned at top · Live polling every 3s
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) =>
              onStatusFilterChange(e.target.value as BookingStatus | "active" | "all")
            }
            className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-rose-500 focus:outline-none"
          >
            <option value="active">Active Trips Only</option>
            <option value="all">All Statuses</option>
            <option value="requested">Requested</option>
            <option value="assigned">Assigned</option>
            <option value="en_route">En Route</option>
            <option value="at_pickup">At Pickup</option>
            <option value="to_hospital">To Hospital</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) =>
              onPriorityFilterChange(e.target.value as Priority | "all")
            }
            className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-rose-500 focus:outline-none"
          >
            <option value="all">All Priorities</option>
            <option value="critical">Critical</option>
            <option value="urgent">Urgent</option>
            <option value="normal">Normal</option>
          </select>
        </div>
      </div>

      {sortedBookings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          No bookings match the selected filters. Create a booking or switch filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {sortedBookings.map((booking) => {
            const isBusy = busyBookingId === booking.id;
            const nextStatus = getNextStatus(booking.status);
            const cancellable = canCancel(booking.status);

            return (
              <div
                key={booking.id}
                className={`flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/85 p-4 ${
                  CARD_ACCENT[booking.status]
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs text-slate-400">
                        #{booking.id}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          PRIORITY_BADGE[booking.priority]
                        }`}
                      >
                        {booking.priority}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                          STATUS_STYLE[booking.status]
                        }`}
                      >
                        {formatStatusLabel(booking.status)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onInspect(booking.id)}
                      className="text-[11px] font-medium text-slate-400 underline hover:text-white"
                    >
                      History
                    </button>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-sm font-semibold text-white">
                        {booking.patientName}
                      </h3>
                      <span className="font-mono text-xs text-slate-400">
                        {booking.phone}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Hospital: {booking.destinationHospital}
                    </p>
                    <p className="font-mono text-[11px] text-slate-400">
                      Pickup: {booking.pickup.latitude.toFixed(4)},{" "}
                      {booking.pickup.longitude.toFixed(4)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between rounded-lg bg-slate-950/85 px-3 py-2 text-xs text-slate-300">
                    <div>
                      Ambulance:{" "}
                      {booking.ambulance ? (
                        <span className="font-mono font-semibold text-emerald-300">
                          {booking.ambulance.vehicleNumber} ({booking.ambulance.type})
                        </span>
                      ) : (
                        <span className="text-amber-300">Unassigned</span>
                      )}
                    </div>
                    {booking.etaMinutes !== null && (
                      <span className="rounded bg-sky-950 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-300 border border-sky-800/70">
                        ETA ~{booking.etaMinutes}m
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {booking.status === "requested" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void onAssign(booking.id)}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      {isBusy ? "Assigning..." : "Assign Nearest"}
                    </button>
                  )}

                  {booking.status !== "requested" && nextStatus && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void onAdvance(booking.id, nextStatus)}
                      className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold capitalize text-white hover:bg-blue-500 disabled:opacity-50"
                    >
                      {isBusy
                        ? "Updating..."
                        : `Move to ${formatStatusLabel(nextStatus)}`}
                    </button>
                  )}

                  {cancellable && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void onCancel(booking.id)}
                      className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
