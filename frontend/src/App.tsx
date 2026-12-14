import { useCallback, useEffect, useState } from "react";
import { dispatchApi } from "./api/dispatchApi";
import { AmbulanceFleetBar } from "./components/AmbulanceFleetBar";
import { BookingForm } from "./components/BookingForm";
import { BookingHistoryModal } from "./components/BookingHistoryModal";
import { DailySummaryBar } from "./components/DailySummaryBar";
import { DispatchBoard } from "./components/DispatchBoard";
import {
  Ambulance,
  Booking,
  BookingDetails,
  BookingStatus,
  DailySummary,
  NewBookingPayload,
  Priority,
} from "./types/dispatch";

const ACTIVE_STATUSES: BookingStatus[] = [
  "requested",
  "assigned",
  "en_route",
  "at_pickup",
  "to_hospital",
];

export function App() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [ambulances, setAmbulances] = useState<Ambulance[]>([]);
  const [summary, setSummary] = useState<DailySummary | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<BookingDetails | null>(null);

  const [statusFilter, setStatusFilter] = useState<BookingStatus | "active" | "all">(
    "active"
  );
  const [priorityFilter, setPriorityFilter] = useState<Priority | "all">("all");

  const [bannerError, setBannerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [busyBookingId, setBusyBookingId] = useState<number | null>(null);

  const refreshAll = useCallback(async () => {
    try {
      const statusesParam =
        statusFilter === "active"
          ? ACTIVE_STATUSES
          : statusFilter === "all"
            ? undefined
            : [statusFilter];

      const [bookingRes, ambList, dailyStats] = await Promise.all([
        dispatchApi.listBookings({
          ...(statusesParam ? { statuses: statusesParam } : {}),
          ...(priorityFilter !== "all" ? { priority: priorityFilter } : {}),
          page: 1,
          limit: 50,
        }),
        dispatchApi.listAmbulances(),
        dispatchApi.getDailySummary(),
      ]);

      setBookings(bookingRes.data);
      setAmbulances(ambList);
      setSummary(dailyStats);
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : "Failed to sync dispatch board"
      );
    }
  }, [statusFilter, priorityFilter]);

  useEffect(() => {
    void refreshAll();
    const interval = setInterval(() => {
      void refreshAll();
    }, 3000);
    return () => clearInterval(interval);
  }, [refreshAll]);

  const handleCreateBooking = async (payload: NewBookingPayload) => {
    setBannerError(null);
    setSubmitting(true);
    try {
      await dispatchApi.createBooking(payload);
      await refreshAll();
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssign = async (bookingId: number) => {
    setBannerError(null);
    setBusyBookingId(bookingId);
    try {
      await dispatchApi.assignAmbulance(bookingId);
      await refreshAll();
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Assignment failed");
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleAdvance = async (bookingId: number, nextStatus: BookingStatus) => {
    setBannerError(null);
    setBusyBookingId(bookingId);
    try {
      await dispatchApi.changeStatus(bookingId, nextStatus);
      await refreshAll();
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Status update failed");
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleCancel = async (bookingId: number) => {
    setBannerError(null);
    setBusyBookingId(bookingId);
    try {
      await dispatchApi.changeStatus(bookingId, "cancelled");
      await refreshAll();
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Cancellation failed");
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleInspect = async (bookingId: number) => {
    setBannerError(null);
    try {
      const details = await dispatchApi.getBookingDetails(bookingId);
      setSelectedBooking(details);
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : "Could not load booking history"
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <span className="inline-block h-3 w-3 rounded-full bg-rose-500" />
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">
                Rapid Dispatch
              </h1>
              <p className="text-xs text-slate-400">
                RED.Health Emergency Ambulance Control · Hyderabad
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void refreshAll()}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            Refresh Now
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
        {bannerError && (
          <div
            role="alert"
            className="flex items-center justify-between rounded-xl border border-red-700 bg-red-950/85 px-4 py-3 text-sm text-red-200"
          >
            <span>{bannerError}</span>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              className="ml-4 text-xs underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <DailySummaryBar summary={summary} />
        <AmbulanceFleetBar ambulances={ambulances} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <BookingForm onCreate={handleCreateBooking} submitting={submitting} />
          </div>
          <div className="lg:col-span-7">
            <DispatchBoard
              bookings={bookings}
              busyBookingId={busyBookingId}
              statusFilter={statusFilter}
              priorityFilter={priorityFilter}
              onStatusFilterChange={setStatusFilter}
              onPriorityFilterChange={setPriorityFilter}
              onAssign={handleAssign}
              onAdvance={handleAdvance}
              onCancel={handleCancel}
              onInspect={handleInspect}
            />
          </div>
        </div>
      </main>

      <BookingHistoryModal
        booking={selectedBooking}
        onClose={() => setSelectedBooking(null)}
      />
    </div>
  );
}

export default App;
