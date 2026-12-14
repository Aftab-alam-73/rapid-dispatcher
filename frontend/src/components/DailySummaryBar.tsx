import React from "react";
import { DailySummary } from "../types/dispatch";

interface DailySummaryBarProps {
  summary: DailySummary | null;
}

export const DailySummaryBar: React.FC<DailySummaryBarProps> = ({ summary }) => {
  if (!summary) return null;

  const activeCount =
    summary.byStatus.requested +
    summary.byStatus.assigned +
    summary.byStatus.en_route +
    summary.byStatus.at_pickup +
    summary.byStatus.to_hospital;

  return (
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5">
        <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Today's Bookings ({summary.date})
        </div>
        <div className="mt-1 text-2xl font-bold text-white">{summary.total}</div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5">
        <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Active Trips
        </div>
        <div className="mt-1 text-2xl font-bold text-amber-300">{activeCount}</div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5">
        <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Completed
        </div>
        <div className="mt-1 text-2xl font-bold text-emerald-400">
          {summary.byStatus.completed}
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5">
        <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Cancelled
        </div>
        <div className="mt-1 text-2xl font-bold text-slate-300">
          {summary.byStatus.cancelled}
        </div>
      </div>

      <div className="col-span-2 rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 sm:col-span-1">
        <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Avg Time to Pickup
        </div>
        <div className="mt-1 text-2xl font-bold text-sky-300">
          {summary.averageMinutesToPickup !== null
            ? `${summary.averageMinutesToPickup}m`
            : "—"}
        </div>
      </div>
    </section>
  );
};
