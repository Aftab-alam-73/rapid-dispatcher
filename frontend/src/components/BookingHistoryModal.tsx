import React from "react";
import { BookingDetails } from "../types/dispatch";
import { formatStatusLabel } from "../utils/bookingFlow";

interface BookingHistoryModalProps {
  booking: BookingDetails | null;
  onClose: () => void;
}

export const BookingHistoryModal: React.FC<BookingHistoryModalProps> = ({
  booking,
  onClose,
}) => {
  if (!booking) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-800 pb-3">
          <div>
            <div className="font-mono text-xs text-slate-400">
              Booking #{booking.id} · {booking.priority.toUpperCase()}
            </div>
            <h3 className="text-base font-bold text-white">{booking.patientName}</h3>
            <p className="text-xs text-slate-400">{booking.destinationHospital}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
          >
            Close
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Status Timeline
          </div>
          <ol className="relative ml-2 border-l border-slate-700 space-y-3 pl-4">
            {booking.statusHistory.map((entry, idx) => (
              <li key={`${entry.status}-${idx}`} className="relative">
                <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-rose-500" />
                <div className="text-xs font-semibold capitalize text-white">
                  {formatStatusLabel(entry.status)}
                </div>
                <div className="font-mono text-[11px] text-slate-400">
                  {new Date(entry.changedAt).toLocaleString()}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
};
