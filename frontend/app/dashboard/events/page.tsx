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
  labelClass,
  panelClass,
  statusStyles,
} from "../_lib/dashboard-data";

const statuses = ["all", "pending", "confirmed", "approved", "rejected", "cancelled"] as const;

function validateEventForm(form: EventCreate) {
  if (!form.event_date || !form.event_time || !form.event_duration) {
    throw new Error("Event date, time and duration are required");
  }
}

export default function EventsPage() {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [eventForm, setEventForm] = useState<EventCreate>(emptyEvent);
  const [statusFilter, setStatusFilter] = useState<(typeof statuses)[number]>("all");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const filteredEvents = useMemo(() => {
    return events
      .filter((event) => statusFilter === "all" || event.status === statusFilter)
      .sort((a, b) => `${a.event_date}${a.event_time || ""}`.localeCompare(`${b.event_date}${b.event_time || ""}`));
  }, [events, statusFilter]);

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
      setError(err instanceof Error ? err.message : "Could not load events");
    });
  }, []);

  const saveEvent = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSaving(true);

    try {
      validateEventForm(eventForm);
      await api.createEvent(cleanEventPayload(eventForm));
      setEventForm(emptyEvent);
      await loadData();
      setMessage("Event created successfully");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create event");
    } finally {
      setIsSaving(false);
    }
  };

  const deleteEvent = async (eventToDelete: Event) => {
    if (!window.confirm(`Delete booking for ${eventToDelete.customer_name}?`)) {
      return;
    }

    setError("");
    setMessage("");

    try {
      await api.deleteEvent(eventToDelete.id);
      await loadData();
      setMessage("Event deleted");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete event");
    }
  };

  return (
    <DashboardShell>
      <Notice message={message} error={error} />

      <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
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
                onChange={(event) => setEventForm({ ...eventForm, event_date: event.target.value })}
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

        <section className={panelClass}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={labelClass}>Trello-style blocks</p>
              <h2 className="mt-1 text-2xl font-semibold">Events</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {statuses.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
                    statusFilter === status
                      ? "bg-orange-900 text-white shadow-lg"
                      : "border border-orange-300 bg-orange-100 text-orange-900 hover:bg-orange-200"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {filteredEvents.length ? (
              filteredEvents.map((event) => (
                <article
                  key={event.id}
                  className="rounded-md border-2 border-orange-400 bg-gradient-to-br from-white to-orange-50 p-4 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-orange-700">{event.event_date}</p>
                      <Link href={`/dashboard/events/${event.id}`} className="mt-1 block text-xl font-semibold hover:text-orange-800">
                        {artistName(artists, event.artist_id)}
                      </Link>
                      <p className="mt-2 text-sm text-zinc-600">
                        {event.customer_name} | {event.city} | {event.event_time || "No time"}
                        {event.event_duration ? ` | ${event.event_duration}m` : ""}
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${statusStyles[event.status]}`}>
                      {event.status}
                    </span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link
                      href={`/dashboard/events/${event.id}`}
                      className="rounded-md bg-orange-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-orange-800"
                    >
                      Open
                    </Link>
                    <button
                      type="button"
                      onClick={() => deleteEvent(event)}
                      className="rounded-md border border-rose-300 bg-white px-3 py-1.5 text-sm font-medium text-rose-800 hover:bg-rose-50"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <p className="rounded-md border border-dashed border-zinc-300 py-8 text-center text-sm text-zinc-500 md:col-span-2">
                No events found.
              </p>
            )}
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
