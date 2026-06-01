"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import type { Artist, Event, EventCreate } from "@/lib/api";
import { DashboardShell, Notice } from "../_components/dashboard-shell";
import {
  artistName,
  buttonClass,
  cleanEventPayload,
  emptyEvent,
  inputClass,
  isFinalEvent,
  isOpenEvent,
  labelClass,
  panelClass,
  statusStyles,
} from "../_lib/dashboard-data";

function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function dateKey(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatSelectedDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default function CalendarPage() {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [eventForm, setEventForm] = useState<EventCreate>(emptyEvent);
  const [visibleMonth, setVisibleMonth] = useState(() => new Date());
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const loadData = async () => {
    const [artistsData, eventsData] = await Promise.all([
      api.getArtists(0, 100),
      api.getEvents(0, 100),
    ]);
    setArtists(artistsData);
    setEvents(eventsData);
  };

  useEffect(() => {
    loadData().catch((err) => {
      setError(err instanceof Error ? err.message : "Could not load calendar");
    });
  }, []);

  useEffect(() => {
    if (selectedDate) {
      setEventForm((current) => ({ ...current, event_date: selectedDate }));
    }
  }, [selectedDate]);

  const eventsByDate = useMemo(() => {
    return events.reduce<Record<string, Event[]>>((map, event) => {
      map[event.event_date] = [...(map[event.event_date] || []), event];
      return map;
    }, {});
  }, [events]);

  const selectedEvents = selectedDate ? eventsByDate[selectedDate] || [] : [];
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const calendarCells = [
    ...Array.from({ length: firstDay }, () => ""),
    ...Array.from({ length: daysInMonth }, (_, index) => dateKey(year, month, index + 1)),
  ];

  const saveEvent = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSaving(true);

    try {
      if (!eventForm.event_date || !eventForm.event_time || !eventForm.event_duration) {
        setError("Event date, time and duration are required");
        setIsSaving(false);
        return;
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const selectedDateTime = new Date(eventForm.event_date + 'T00:00:00');
      selectedDateTime.setHours(0, 0, 0, 0);

      if (selectedDateTime < today) {
        setError("❌ Cannot create events for past dates");
        setIsSaving(false);
        return;
      }

      // Validate time if provided
      if (eventForm.event_time) {
        const [hours, minutes] = eventForm.event_time.split(":").map(Number);
        const now = new Date();
        
        if (selectedDateTime.getTime() === today.getTime()) {
          // Same day - check if time has passed
          const currentHours = now.getHours();
          const currentMinutes = now.getMinutes();
          
          if (hours < currentHours || (hours === currentHours && minutes <= currentMinutes)) {
            setError("❌ Cannot create events for past times");
            setIsSaving(false);
            return;
          }
        }
      }

      await api.createEvent(cleanEventPayload(eventForm));
      setEventForm({ ...emptyEvent, event_date: selectedDate });
      await loadData();
      setMessage("✅ Event created successfully!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create event");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardShell>
      <Notice message={message} error={error} />

      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className={labelClass}>Calendar</p>
          <h2 className="mt-1 text-2xl font-semibold">Agent schedule</h2>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setVisibleMonth(new Date(year, month - 1, 1))}
            className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-medium shadow-sm transition-all duration-200 hover:bg-zinc-50 hover:shadow-md hover:scale-105"
          >
            Previous
          </button>
          <div className="rounded-md bg-zinc-950 px-4 py-2 text-sm font-semibold text-white transition-all duration-300 shadow-md">
            {monthKey(visibleMonth)}
          </div>
          <button
            type="button"
            onClick={() => setVisibleMonth(new Date(year, month + 1, 1))}
            className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-medium shadow-sm transition-all duration-200 hover:bg-zinc-50 hover:shadow-md hover:scale-105"
          >
            Next
          </button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[420px_1fr_360px]">
        {selectedDate && (
          <form onSubmit={saveEvent} className={panelClass}>
            <p className={labelClass}>Bookings</p>
            <h2 className="mt-1 text-2xl font-semibold">Create event</h2>
            <div className="mt-5 grid gap-4">
              <select
                className={inputClass}
                value={eventForm.artist_id || ""}
                onChange={(event) => setEventForm({ ...eventForm, artist_id: Number(event.target.value) })}
                required
              >
                <option value="">Choose artist</option>
                {artists.map((artist) => (
                  <option key={artist.id} value={artist.id}>
                    {artist.name}
                  </option>
                ))}
              </select>
              <input
                className={inputClass}
                placeholder="Customer name"
                value={eventForm.customer_name}
                onChange={(event) => setEventForm({ ...eventForm, customer_name: event.target.value })}
                required
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  className={inputClass}
                  type="date"
                  value={eventForm.event_date}
                  onChange={(event) => {
                    setSelectedDate(event.target.value);
                    setEventForm({ ...eventForm, event_date: event.target.value });
                  }}
                  required
                />
                <input
                  className={inputClass}
                  type="time"
                  value={eventForm.event_time}
                  onChange={(event) => setEventForm({ ...eventForm, event_time: event.target.value })}
                  required
                />
              </div>
              <input
                className={inputClass}
                type="number"
                min="15"
                step="15"
                placeholder="Duration in minutes"
                value={eventForm.event_duration || ""}
                onChange={(event) =>
                  setEventForm({
                    ...eventForm,
                    event_duration: event.target.value ? Number(event.target.value) : undefined,
                  })
                }
                required
              />
              <input
                className={inputClass}
                placeholder="City"
                value={eventForm.city}
                onChange={(event) => setEventForm({ ...eventForm, city: event.target.value })}
                required
              />
              <input
                className={inputClass}
                placeholder="Venue"
                value={eventForm.venue}
                onChange={(event) => setEventForm({ ...eventForm, venue: event.target.value })}
              />
              <input
                className={inputClass}
                type="number"
                min="1"
                step="0.01"
                placeholder="Price"
                value={eventForm.price}
                onChange={(event) => setEventForm({ ...eventForm, price: event.target.value })}
                required
              />
              <textarea
                className={inputClass}
                placeholder="Internal notes"
                value={eventForm.notes}
                onChange={(event) => setEventForm({ ...eventForm, notes: event.target.value })}
                rows={3}
              />
            </div>
            <button
              type="submit"
              disabled={isSaving || artists.length === 0}
              className={`${buttonClass} mt-5`}
            >
              {isSaving ? "Saving..." : "Save event"}
            </button>
          </form>
        )}

        <section className={`${panelClass} ${selectedDate ? "" : "xl:col-span-2"}`}>
          <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold uppercase text-orange-900 tracking-wider">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div key={day}>{day}</div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-7 gap-2">
            {calendarCells.map((cell, index) => {
              if (!cell) {
                return <div key={`empty-${index}`} className="min-h-24" />;
              }

              const dayEvents = eventsByDate[cell] || [];
              const hasFinal = dayEvents.some(isFinalEvent);
              const hasOpen = dayEvents.some(isOpenEvent);
              const isSelected = selectedDate === cell;
              
              let buttonClasses = "calendar-day min-h-24 rounded-md border-2 p-2 text-left shadow-md transition-colors duration-150 cursor-pointer hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-orange-300 ";
              
              if (hasFinal) {
                buttonClasses += "border-rose-600 bg-gradient-to-br from-rose-400 to-orange-400 text-rose-900 font-bold hover:from-rose-500 hover:to-orange-500";
              } else if (hasOpen) {
                buttonClasses += "border-amber-600 bg-gradient-to-br from-amber-400 to-yellow-400 text-amber-900 font-bold hover:from-amber-500 hover:to-yellow-500";
              } else {
                buttonClasses += "border-orange-400 bg-gradient-to-br from-white to-orange-50 text-zinc-900 hover:from-orange-50 hover:to-orange-100";
              }

              if (isSelected) {
                buttonClasses += " ring-4 ring-orange-600 ring-offset-2";
              }

              return (
                <button
                  key={`${cell}-${index}`}
                  type="button"
                  onMouseDown={() => setSelectedDate(cell)}
                  onClick={() => setSelectedDate(cell)}
                  aria-pressed={isSelected}
                  className={buttonClasses}
                >
                  <>
                    <span className="text-sm font-semibold block">{Number(cell.slice(-2))}</span>
                    <div className="mt-2 space-y-1">
                      {dayEvents.slice(0, 2).map((event) => (
                        <div key={event.id} className="truncate text-xs font-semibold">
                          {artistName(artists, event.artist_id)}
                        </div>
                      ))}
                      {dayEvents.length > 2 && (
                        <div className="text-xs font-bold">+{dayEvents.length - 2}</div>
                      )}
                    </div>
                  </>
                </button>
              );
            })}
          </div>
        </section>

        <aside className={`${panelClass} overflow-hidden max-h-[calc(100vh-120px)]`}>
          <p className={labelClass}>Selected day</p>
          <h3 className="mt-1 text-lg font-bold text-orange-900">{selectedDate ? formatSelectedDate(selectedDate) : "Choose a date"}</h3>

          <div className="mt-4 space-y-3">
            {selectedEvents.length ? (
              selectedEvents.map((event) => (
                <Link
                  key={event.id}
                  href={`/dashboard/events/${event.id}`}
                  className="block rounded-md border-2 border-orange-400 bg-gradient-to-br from-white to-orange-50 p-3 transition-colors duration-200 hover:bg-orange-100 hover:shadow-lg hover:border-orange-500 cursor-pointer"
                >
                  <p className="font-semibold text-orange-900 truncate">{artistName(artists, event.artist_id)}</p>
                  <p className="text-xs text-zinc-700 font-medium truncate">
                    {event.customer_name}
                  </p>
                  <p className="text-xs text-zinc-600 mt-1">
                    {event.event_time || "No time"} 
                    {event.event_duration && ` · ${event.event_duration}m`}
                  </p>
                  <span className={`inline-block mt-2 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${statusStyles[event.status]}`}>
                    {event.status}
                  </span>
                </Link>
              ))
            ) : (
              <p className="rounded-md border border-dashed border-zinc-300 py-8 text-center text-sm text-zinc-500">
                No events for this day.
              </p>
            )}
          </div>
        </aside>
      </div>
    </DashboardShell>
  );
}
