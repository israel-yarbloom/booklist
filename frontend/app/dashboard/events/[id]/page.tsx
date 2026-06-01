"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { Artist, Event } from "@/lib/api";
import { DashboardShell, Notice } from "../../_components/dashboard-shell";
import { artistName, labelClass, panelClass, statusStyles } from "../../_lib/dashboard-data";

export default function EventDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const eventId = Number(params.id);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [event, setEvent] = useState<Event | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadData = async () => {
    const [artistsData, eventData] = await Promise.all([
      api.getArtists(0, 100),
      api.getEvent(eventId),
    ]);
    setArtists(artistsData);
    setEvent(eventData);
  };

  useEffect(() => {
    loadData().catch((err) => {
      setError(err instanceof Error ? err.message : "Could not load event");
    });
  }, [eventId]);

  const updateStatus = async (
    status: "confirmed" | "approved" | "rejected" | "cancelled"
  ) => {
    setError("");
    setMessage("");

    try {
      await api.updateEventStatus(eventId, status);
      await loadData();
      setMessage("Event status updated");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update event");
    }
  };

  const deleteEvent = async () => {
    if (!event || !window.confirm(`Delete booking for ${event.customer_name}?`)) {
      return;
    }

    try {
      await api.deleteEvent(event.id);
      router.push("/dashboard/events");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete event");
    }
  };

  return (
    <DashboardShell>
      <Notice message={message} error={error} />

      {!event ? (
        <div className={panelClass}>Loading event...</div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <section className={panelClass}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className={labelClass}>Event details</p>
                <h2 className="mt-1 text-3xl font-semibold">
                  {artistName(artists, event.artist_id)}
                </h2>
                <p className="mt-2 text-zinc-600">{event.customer_name}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${statusStyles[event.status]}`}>
                {event.status}
              </span>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="rounded-md bg-zinc-50 p-4">
                <p className={labelClass}>Date and time</p>
                <p className="mt-2 font-semibold">
                  {event.event_date} {event.event_time || ""}
                </p>
              </div>
              <div className="rounded-md bg-zinc-50 p-4">
                <p className={labelClass}>Location</p>
                <p className="mt-2 font-semibold">
                  {event.city}
                  {event.venue ? `, ${event.venue}` : ""}
                </p>
              </div>
              <div className="rounded-md bg-zinc-50 p-4">
                <p className={labelClass}>Agent price</p>
                <p className="mt-2 font-semibold">{event.price}</p>
              </div>
              <div className="rounded-md bg-zinc-50 p-4">
                <p className={labelClass}>Artist link</p>
                <Link
                  href={`/dashboard/artists/${event.artist_id}`}
                  className="mt-2 inline-block font-semibold text-teal-700 hover:text-teal-900"
                >
                  Open artist page
                </Link>
              </div>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="rounded-md border border-zinc-200 p-4">
                <p className={labelClass}>Special requests</p>
                <p className="mt-2 text-sm leading-6 text-zinc-700">
                  {event.special_requests || "No special requests."}
                </p>
              </div>
              <div className="rounded-md border border-zinc-200 p-4">
                <p className={labelClass}>Internal notes</p>
                <p className="mt-2 text-sm leading-6 text-zinc-700">
                  {event.notes || "No notes."}
                </p>
              </div>
            </div>
          </section>

          <aside className={panelClass}>
            <p className={labelClass}>Actions</p>
            <h3 className="mt-1 text-xl font-semibold">Update status</h3>
            <div className="mt-5 grid gap-2">
              <button
                type="button"
                onClick={() => updateStatus("confirmed")}
                className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-100"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => updateStatus("approved")}
                className="rounded-md border border-sky-300 bg-sky-50 px-3 py-2 text-sm font-medium text-sky-800 hover:bg-sky-100"
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => updateStatus("rejected")}
                className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800 hover:bg-amber-100"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => updateStatus("cancelled")}
                className="rounded-md border border-rose-300 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800 hover:bg-rose-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={deleteEvent}
                className="rounded-md bg-zinc-950 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800"
              >
                Delete event
              </button>
            </div>
            <div className="mt-6 rounded-md bg-zinc-50 p-3 text-xs leading-5 text-zinc-500">
              Status history is planned in the roadmap, but the backend does not store status-change history yet.
            </div>
          </aside>
        </div>
      )}
    </DashboardShell>
  );
}
