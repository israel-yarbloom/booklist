"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import type { Artist, Event, EventCreate } from "@/lib/api";
import { DashboardShell, Notice } from "../../_components/dashboard-shell";
import {
  buttonClass,
  cleanEventPayload,
  emptyEvent,
  inputClass,
  labelClass,
  panelClass,
  statusStyles,
} from "../../_lib/dashboard-data";

export default function ArtistDetailPage() {
  const params = useParams<{ id: string }>();
  const artistId = Number(params.id);
  const [artist, setArtist] = useState<Artist | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [eventForm, setEventForm] = useState<EventCreate>({
    ...emptyEvent,
    artist_id: artistId,
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const loadData = async () => {
    const [artistData, eventsData] = await Promise.all([
      api.getArtist(artistId),
      api.getEvents(0, 100, { artist_id: artistId }),
    ]);
    setArtist(artistData);
    setEvents(eventsData);
  };

  useEffect(() => {
    setEventForm({ ...emptyEvent, artist_id: artistId });
    loadData().catch((err) => {
      setError(err instanceof Error ? err.message : "Could not load artist");
    });
  }, [artistId]);

  const sortedEvents = useMemo(() => {
    return [...events].sort((a, b) => a.event_date.localeCompare(b.event_date));
  }, [events]);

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

      await api.createEvent(cleanEventPayload({ ...eventForm, artist_id: artistId }));
      setEventForm({ ...emptyEvent, artist_id: artistId });
      await loadData();
      setMessage("Event created");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create event");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardShell>
      <Notice message={message} error={error} />

      {!artist ? (
        <div className={panelClass}>Loading artist...</div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
          <div className="space-y-6">
            <aside className={panelClass}>
              <p className={labelClass}>Artist profile</p>
              <h2 className="mt-1 text-3xl font-semibold">{artist.name}</h2>
              <div className="mt-5 space-y-3 text-sm text-zinc-700">
                <p>Genre: {artist.genre || "Not set"}</p>
                <p>Phone: {artist.phone || "Not set"}</p>
                <p>Email: {artist.email || "Not set"}</p>
                <p>Status: {artist.is_active ? "Active" : "Inactive"}</p>
              </div>
              {artist.biography && (
                <p className="mt-5 rounded-md bg-zinc-50 p-3 text-sm leading-6 text-zinc-600">
                  {artist.biography}
                </p>
              )}
              <p className="mt-5 text-xs text-zinc-500">
                Direct link: /dashboard/artists/{artist.id}
              </p>
            </aside>

            <form onSubmit={saveEvent} className={panelClass}>
              <p className={labelClass}>New booking</p>
              <h3 className="mt-1 text-xl font-semibold">Create event for {artist.name}</h3>
              <div className="mt-5 grid gap-3">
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
              <button type="submit" disabled={isSaving} className={`${buttonClass} mt-4 w-full`}>
                {isSaving ? "Saving..." : "Save event"}
              </button>
            </form>
          </div>

          <section className={panelClass}>
            <div className="flex items-center justify-between">
              <div>
                <p className={labelClass}>Schedule</p>
                <h3 className="mt-1 text-2xl font-semibold">Artist events</h3>
              </div>
              <span className="rounded-full bg-zinc-100 px-3 py-1 text-sm text-zinc-600">
                {sortedEvents.length} events
              </span>
            </div>

            <div className="mt-5 space-y-3">
              {sortedEvents.length ? (
                sortedEvents.map((event) => (
                  <Link
                    key={event.id}
                    href={`/dashboard/events/${event.id}`}
                    className="block rounded-md border border-zinc-200 bg-zinc-50 p-4 hover:bg-white"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{event.event_date}</p>
                        <p className="mt-1 text-sm text-zinc-600">
                          {event.customer_name} | {event.city}
                          {event.venue ? ` | ${event.venue}` : ""}
                        </p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${statusStyles[event.status]}`}>
                        {event.status}
                      </span>
                    </div>
                  </Link>
                ))
              ) : (
                <p className="rounded-md border border-dashed border-zinc-300 py-8 text-center text-sm text-zinc-500">
                  No events for this artist.
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </DashboardShell>
  );
}
