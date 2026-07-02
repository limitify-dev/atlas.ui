"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarPlus, ChevronLeft, ChevronRight, MapPin, Trash2, X } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import {
  createEvent,
  deleteEvent,
  getEvents,
  type SchoolEvent,
} from "@/lib/events";

interface EventCalendarCardProps {
  secondTabLabel?: string;
  /** Whether the current user can add/remove events (admins/staff). */
  canManage?: boolean;
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function isoDay(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function eventDayKey(iso: string) {
  // The eventDate is an ISO timestamp; key by its local calendar day.
  const d = new Date(iso);
  return isoDay(d);
}

export default function EventCalendarCard({
  secondTabLabel = "Events",
  canManage = true,
}: EventCalendarCardProps) {
  const today = new Date();
  const [viewDate, setViewDate] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  // Add-event form
  const [showAdd, setShowAdd] = useState(false);
  const [draft, setDraft] = useState({ title: "", time: "09:00", location: "" });
  const [saving, setSaving] = useState(false);

  const month = viewDate.getMonth();
  const year = viewDate.getFullYear();

  const yearOptions = Array.from({ length: 9 }, (_, i) => today.getFullYear() - 4 + i);

  // Load events for the visible month
  function reload() {
    setIsLoading(true);
    const from = new Date(year, month, 1).toISOString();
    const to = new Date(year, month + 1, 0, 23, 59, 59).toISOString();
    getEvents({ from, to })
      .then(setEvents)
      .catch(() => setEvents([]))
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, year]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, SchoolEvent[]>();
    for (const e of events) {
      const key = eventDayKey(e.eventDate);
      const arr = map.get(key) ?? [];
      arr.push(e);
      map.set(key, arr);
    }
    return map;
  }, [events]);

  const { monthLabel, cells } = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const mondayBasedOffset = (firstDay.getDay() + 6) % 7;
    const label = firstDay.toLocaleString("en-US", { month: "short", year: "numeric" });
    const leading = Array.from({ length: mondayBasedOffset }, (_, i) => ({
      key: `empty-${i}`,
      value: null as number | null,
    }));
    const days = Array.from({ length: daysInMonth }, (_, i) => ({
      key: `day-${i + 1}`,
      value: i + 1,
    }));
    return { monthLabel: label, cells: [...leading, ...days] };
  }, [month, year]);

  const goPrevMonth = () => setViewDate(new Date(year, month - 1, 1));
  const goNextMonth = () => setViewDate(new Date(year, month + 1, 1));

  const selectedEvents = selectedDay ? (eventsByDay.get(selectedDay) ?? []) : [];

  async function submitEvent() {
    if (!draft.title.trim() || !selectedDay) return;
    setSaving(true);
    try {
      const eventDate = new Date(`${selectedDay}T${draft.time || "09:00"}:00`).toISOString();
      await createEvent({
        title: draft.title.trim(),
        eventDate,
        location: draft.location.trim() || undefined,
      });
      setDraft({ title: "", time: "09:00", location: "" });
      setShowAdd(false);
      reload();
    } finally {
      setSaving(false);
    }
  }

  async function removeEvent(id: string) {
    await deleteEvent(id);
    setEvents((prev) => prev.filter((e) => e.id !== id));
  }

  return (
    <SketchCard
      title="Event Calendar"
      titleColor="#f7f7f7"
      className="border-0 bg-[#2F5FA1] min-h-96"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <button
          onClick={goPrevMonth}
          aria-label="Previous month"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-white/85 hover:bg-white/20"
        >
          <ChevronLeft size={14} />
        </button>

        <div className="flex items-center gap-1.5">
          <select
            value={month}
            onChange={(e) => setViewDate(new Date(year, Number(e.target.value), 1))}
            className="rounded-md border border-white/20 bg-white/10 px-2 py-1 text-xs text-white/90 outline-none"
          >
            {MONTHS.map((m, idx) => (
              <option key={m} value={idx} className="text-[#1A1020]">
                {m}
              </option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setViewDate(new Date(Number(e.target.value), month, 1))}
            className="rounded-md border border-white/20 bg-white/10 px-2 py-1 text-xs text-white/90 outline-none"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y} className="text-[#1A1020]">
                {y}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={goNextMonth}
          aria-label="Next month"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-white/85 hover:bg-white/20"
        >
          <ChevronRight size={14} />
        </button>
      </div>

      <div className="mb-3 flex items-center justify-between">
        <div className="body-font text-xs font-medium text-white/70">{monthLabel}</div>
        <span className="rounded-full border border-white/20 bg-white/10 px-2 py-1 body-font text-[11px] text-white/80">
          {isLoading ? "Loading…" : `${events.length} ${secondTabLabel}`}
        </span>
      </div>

      <div className="mb-2 grid grid-cols-7 gap-2">
        {["MO", "TU", "WE", "TH", "FR", "SA", "SU"].map((label) => (
          <div key={label} className="text-center body-font text-[11px] font-medium text-white/45">
            {label}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-2 text-center">
        {cells.map((cell) => {
          if (cell.value === null) return <div key={cell.key} className="h-8 w-8" />;

          const dayIso = isoDay(new Date(year, month, cell.value));
          const isToday =
            cell.value === today.getDate() &&
            month === today.getMonth() &&
            year === today.getFullYear();
          const isSelected = selectedDay === dayIso;
          const hasEvents = eventsByDay.has(dayIso);

          return (
            <button
              key={cell.key}
              onClick={() => {
                setSelectedDay(isSelected ? null : dayIso);
                setShowAdd(false);
              }}
              className="relative mx-auto h-8 w-8"
            >
              <div
                className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full body-font text-sm transition-colors ${
                  isSelected
                    ? "bg-white text-[#1A1020] font-semibold"
                    : isToday
                      ? "bg-[#F7DD7D] text-[#1A1020] font-semibold"
                      : "bg-white/10 text-white/75 hover:bg-white/20"
                }`}
              >
                {cell.value}
              </div>
              {hasEvents ? (
                <span className="absolute -bottom-0.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#F7DD7D]" />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Selected day panel */}
      {selectedDay && (
        <div className="mt-4 rounded-2xl bg-white/10 p-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="body-font text-xs font-semibold text-white">
              {new Date(`${selectedDay}T00:00:00`).toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
            </p>
            <button onClick={() => setSelectedDay(null)} className="text-white/60 hover:text-white">
              <X size={13} />
            </button>
          </div>

          <div className="space-y-1.5">
            {selectedEvents.length === 0 ? (
              <p className="body-font text-[11px] text-white/55">No events on this day.</p>
            ) : (
              selectedEvents.map((e) => (
                <div
                  key={e.id}
                  className="flex items-start justify-between gap-2 rounded-lg bg-white/10 px-2.5 py-1.5"
                >
                  <div className="min-w-0">
                    <p className="body-font text-xs font-semibold text-white truncate">{e.title}</p>
                    <p className="body-font text-[10px] text-white/60">
                      {new Date(e.eventDate).toLocaleTimeString("en-US", {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                      {e.location ? (
                        <span className="inline-flex items-center gap-0.5">
                          {" · "}
                          <MapPin size={9} /> {e.location}
                        </span>
                      ) : null}
                    </p>
                  </div>
                  {canManage && (
                    <button
                      onClick={() => removeEvent(e.id)}
                      className="shrink-0 text-white/40 hover:text-rose-300"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          {canManage &&
            (showAdd ? (
              <div className="mt-2 space-y-1.5">
                <input
                  autoFocus
                  value={draft.title}
                  onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                  placeholder="Event title"
                  className="w-full rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 body-font text-xs text-white placeholder-white/40 outline-none"
                />
                <div className="flex gap-1.5">
                  <input
                    type="time"
                    value={draft.time}
                    onChange={(e) => setDraft((d) => ({ ...d, time: e.target.value }))}
                    className="rounded-lg border border-white/20 bg-white/10 px-2 py-1.5 body-font text-xs text-white outline-none"
                  />
                  <input
                    value={draft.location}
                    onChange={(e) => setDraft((d) => ({ ...d, location: e.target.value }))}
                    placeholder="Location (optional)"
                    className="min-w-0 flex-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 body-font text-xs text-white placeholder-white/40 outline-none"
                  />
                </div>
                <div className="flex justify-end gap-1.5">
                  <button
                    onClick={() => setShowAdd(false)}
                    className="rounded-lg px-2.5 py-1 body-font text-[11px] font-semibold text-white/70 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={submitEvent}
                    disabled={saving || !draft.title.trim()}
                    className="rounded-lg bg-[#F7DD7D] px-2.5 py-1 body-font text-[11px] font-semibold text-[#1A1020] disabled:opacity-50"
                  >
                    {saving ? "Adding…" : "Add"}
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowAdd(true)}
                className="mt-2 inline-flex items-center gap-1.5 body-font text-[11px] font-semibold text-white/80 hover:text-white"
              >
                <CalendarPlus size={12} /> Add event
              </button>
            ))}
        </div>
      )}
    </SketchCard>
  );
}
