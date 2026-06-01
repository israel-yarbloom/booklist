"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import type { Artist, ArtistCreate, Event } from "@/lib/api";
import { DashboardShell, Notice } from "../_components/dashboard-shell";
import {
  buttonClass,
  cleanArtistPayload,
  emptyArtist,
  GENRES,
  inputClass,
  labelClass,
  panelClass,
  PHONE_COUNTRY_CODES,
} from "../_lib/dashboard-data";

export default function ArtistsPage() {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [artistForm, setArtistForm] = useState<ArtistCreate>(emptyArtist);
  const [countryCode, setCountryCode] = useState("IL");
  const [customGenre, setCustomGenre] = useState("");
  const [showCustomGenre, setShowCustomGenre] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const eventCounts = useMemo(() => {
    return events.reduce<Record<number, number>>((counts, event) => {
      counts[event.artist_id] = (counts[event.artist_id] || 0) + 1;
      return counts;
    }, {});
  }, [events]);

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
      setError(err instanceof Error ? err.message : "Could not load artists");
    });
  }, []);

  const normalizePhone = (phone: string) => {
    const prefix = PHONE_COUNTRY_CODES[countryCode] || "+972";
    let localDigits = phone.replace(/\D/g, "");

    if (!localDigits) {
      return "";
    }

    if (localDigits.startsWith("00")) {
      localDigits = localDigits.slice(2);
    }

    const prefixDigits = prefix.replace(/\D/g, "");
    if (localDigits.startsWith(prefixDigits)) {
      localDigits = localDigits.slice(prefixDigits.length);
    }

    localDigits = localDigits.replace(/^0+/, "");

    if (localDigits.length < 6 || localDigits.length > 12) {
      throw new Error("Phone number is not valid for the selected country code");
    }

    return `${prefix}${localDigits}`;
  };

  const resetForm = () => {
    setArtistForm(emptyArtist);
    setCountryCode("IL");
    setCustomGenre("");
    setShowCustomGenre(false);
    setEditingId(null);
  };

  const saveArtist = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSaving(true);

    try {
      const name = artistForm.name.trim();
      if (!name) {
        throw new Error("Artist name is required");
      }

      const genre = showCustomGenre ? customGenre.trim() : artistForm.genre?.trim();
      if (!genre) {
        throw new Error(showCustomGenre ? "Enter a custom genre" : "Choose a genre");
      }

      const payload = cleanArtistPayload({
        ...artistForm,
        name,
        genre,
        phone: artistForm.phone?.trim() ? normalizePhone(artistForm.phone) : "",
        email: artistForm.email?.trim() || "",
        biography: artistForm.biography?.trim() || "",
      });

      if (editingId) {
        await api.updateArtist(editingId, payload);
        setMessage("Artist updated successfully");
      } else {
        await api.createArtist(payload);
        setMessage("Artist created successfully");
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save artist");
    } finally {
      setIsSaving(false);
    }
  };

  const editArtist = (artist: Artist) => {
    setEditingId(artist.id);
    setArtistForm({
      name: artist.name,
      phone: artist.phone || "",
      genre: artist.genre || "",
      email: artist.email || "",
      biography: artist.biography || "",
    });

    const detectedCountry = Object.entries(PHONE_COUNTRY_CODES).find(([, prefix]) =>
      artist.phone?.startsWith(prefix)
    );
    setCountryCode(detectedCountry?.[0] || "IL");
    setShowCustomGenre(false);
    setCustomGenre("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteArtist = async (artist: Artist) => {
    if (!window.confirm(`Delete ${artist.name}?`)) {
      return;
    }

    setError("");
    setMessage("");

    try {
      await api.deleteArtist(artist.id);
      await loadData();
      setMessage("Artist deleted");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete artist");
    }
  };

  return (
    <DashboardShell>
      <Notice message={message} error={error} />

      <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
        <form onSubmit={saveArtist} className={panelClass} noValidate>
          <p className={labelClass}>{editingId ? "Edit artist" : "Roster"}</p>
          <h2 className="mt-1 text-2xl font-semibold">
            {editingId ? "Update details" : "Add artist"}
          </h2>

          <div className="mt-5 grid gap-4">
            <input
              className={inputClass}
              placeholder="Artist name"
              value={artistForm.name}
              onChange={(event) => setArtistForm({ ...artistForm, name: event.target.value })}
            />

            <div className="grid gap-3 sm:grid-cols-[150px_1fr]">
              <select
                className={inputClass}
                value={countryCode}
                onChange={(event) => setCountryCode(event.target.value)}
              >
                {Object.entries(PHONE_COUNTRY_CODES).map(([code, prefix]) => (
                  <option key={code} value={code}>
                    {code} ({prefix})
                  </option>
                ))}
              </select>
              <input
                className={inputClass}
                type="tel"
                inputMode="tel"
                placeholder="Phone"
                value={artistForm.phone}
                onChange={(event) => setArtistForm({ ...artistForm, phone: event.target.value })}
              />
            </div>

            <div className="grid gap-3">
              <select
                className={inputClass}
                value={showCustomGenre ? "other" : artistForm.genre}
                onChange={(event) => {
                  if (event.target.value === "other") {
                    setShowCustomGenre(true);
                    setArtistForm({ ...artistForm, genre: "" });
                    return;
                  }

                  setShowCustomGenre(false);
                  setCustomGenre("");
                  setArtistForm({ ...artistForm, genre: event.target.value });
                }}
              >
                <option value="">Choose genre</option>
                {GENRES.map((genre) => (
                  <option key={genre} value={genre === "Other" ? "other" : genre}>
                    {genre}
                  </option>
                ))}
              </select>

              {showCustomGenre && (
                <input
                  className={inputClass}
                  placeholder="Custom genre"
                  value={customGenre}
                  onChange={(event) => setCustomGenre(event.target.value)}
                  autoFocus
                />
              )}
            </div>

            <input
              className={inputClass}
              type="email"
              placeholder="Email"
              value={artistForm.email}
              onChange={(event) => setArtistForm({ ...artistForm, email: event.target.value })}
            />
            <textarea
              className={inputClass}
              placeholder="Biography"
              value={artistForm.biography}
              onChange={(event) => setArtistForm({ ...artistForm, biography: event.target.value })}
              rows={4}
            />
          </div>

          <div className="mt-5 flex gap-2">
            <button type="submit" disabled={isSaving} className={`${buttonClass} flex-1`}>
              {isSaving ? "Saving..." : editingId ? "Update artist" : "Save artist"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                disabled={isSaving}
                className="rounded-md border-2 border-zinc-400 bg-white px-4 py-2 text-sm font-bold text-zinc-700 transition-colors hover:bg-zinc-100"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <section className={panelClass}>
          <div className="flex items-center justify-between">
            <div>
              <p className={labelClass}>Artists</p>
              <h2 className="mt-1 text-2xl font-semibold">Signed roster</h2>
            </div>
            <span className="rounded-full border border-orange-400 bg-orange-200 px-3 py-1 text-sm font-semibold text-orange-900">
              {artists.length} total
            </span>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {artists.length ? (
              artists.map((artist) => (
                <article
                  key={artist.id}
                  className="rounded-md border-2 border-orange-400 bg-gradient-to-br from-white to-orange-50 p-4 transition-shadow hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        href={`/dashboard/artists/${artist.id}`}
                        className="text-lg font-semibold hover:text-orange-700"
                      >
                        {artist.name}
                      </Link>
                      <p className="mt-1 text-sm font-medium text-zinc-700">
                        {[artist.genre, artist.phone, artist.email].filter(Boolean).join(" | ")}
                      </p>
                    </div>
                    <span className="rounded-full bg-gradient-to-br from-orange-300 to-amber-300 px-2.5 py-1 text-xs font-bold text-orange-900 ring-2 ring-orange-500">
                      Active
                    </span>
                  </div>
                  <p className="mt-4 text-sm font-bold text-orange-800">
                    {eventCounts[artist.id] || 0} events
                  </p>
                  <div className="mt-4 flex gap-2">
                    <Link
                      href={`/dashboard/artists/${artist.id}`}
                      className="rounded-md bg-orange-700 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-orange-800"
                    >
                      View
                    </Link>
                    <button
                      type="button"
                      onClick={() => editArtist(artist)}
                      className="rounded-md bg-amber-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-amber-700"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteArtist(artist)}
                      className="rounded-md border-2 border-rose-500 bg-white px-3 py-1.5 text-sm font-medium text-rose-800 transition-colors hover:bg-rose-100"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <p className="rounded-md border border-dashed border-zinc-300 py-8 text-center text-sm text-zinc-500 md:col-span-2">
                No artists yet.
              </p>
            )}
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
