import type { Artist, ArtistCreate, Event, EventCreate } from "@/lib/api";

export const inputClass =
  "w-full rounded-md border-2 border-orange-500 bg-white px-3 py-2.5 text-sm font-medium text-zinc-950 placeholder:text-zinc-600 shadow-md transition-colors duration-150 focus:border-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-400 hover:border-orange-600 hover:shadow-lg";

export const labelClass = "text-xs font-bold uppercase text-orange-900 tracking-wider transition-all duration-200";

export const buttonClass =
  "rounded-md bg-gradient-to-br from-orange-600 to-orange-700 px-4 py-2.5 text-sm font-bold text-white shadow-lg transition-colors duration-150 hover:from-orange-700 hover:to-orange-800 hover:shadow-xl disabled:from-zinc-400 disabled:to-zinc-500 disabled:text-zinc-200 disabled:shadow-md disabled:cursor-not-allowed";

export const panelClass = "rounded-lg border-2 border-orange-500 bg-gradient-to-br from-orange-50 to-amber-50 p-6 shadow-lg transition-colors duration-200 hover:border-orange-600 hover:from-orange-100 hover:to-amber-100";

export const emptyArtist: ArtistCreate = {
  name: "",
  phone: "",
  email: "",
  genre: "",
  biography: "",
};

export const PHONE_COUNTRY_CODES: Record<string, string> = {
  "US/CA": "+1",
  "UK": "+44",
  "FR": "+33",
  "DE": "+49",
  "ES": "+34",
  "IT": "+39",
  "IL": "+972",
  "AU": "+61",
  "JP": "+81",
  "IN": "+91",
};

export const GENRES = [
  "Pop",
  "Rock",
  "Jazz",
  "Classical",
  "Hip Hop",
  "Electronic",
  "Folk",
  "Country",
  "Blues",
  "Reggae",
  "Other",
];

export const emptyEvent: EventCreate = {
  artist_id: 0,
  customer_name: "",
  event_date: "",
  event_time: "",
  event_duration: undefined,
  city: "",
  venue: "",
  price: "",
  special_requests: "",
  notes: "",
};

export const statusStyles: Record<Event["status"], string> = {
  pending: "bg-blue-100 text-blue-900 ring-2 ring-blue-300 font-semibold",
  confirmed: "bg-red-100 text-red-900 ring-2 ring-red-300 font-semibold",
  approved: "bg-emerald-100 text-emerald-900 ring-2 ring-emerald-300 font-semibold",
  rejected: "bg-rose-100 text-rose-900 ring-2 ring-rose-300 font-semibold",
  cancelled: "bg-gray-100 text-gray-900 ring-2 ring-gray-300 font-semibold",
};

export function cleanArtistPayload(payload: ArtistCreate): ArtistCreate {
  return {
    name: payload.name,
    ...(payload.phone ? { phone: payload.phone } : {}),
    ...(payload.email ? { email: payload.email } : {}),
    ...(payload.genre ? { genre: payload.genre } : {}),
    ...(payload.biography ? { biography: payload.biography } : {}),
  };
}

export function cleanEventPayload(payload: EventCreate): EventCreate {
  return {
    artist_id: payload.artist_id,
    customer_name: payload.customer_name,
    event_date: payload.event_date,
    city: payload.city,
    price: payload.price,
    ...(payload.event_time ? { event_time: payload.event_time } : {}),
    ...(payload.event_duration ? { event_duration: payload.event_duration } : {}),
    ...(payload.venue ? { venue: payload.venue } : {}),
    ...(payload.special_requests ? { special_requests: payload.special_requests } : {}),
    ...(payload.notes ? { notes: payload.notes } : {}),
  };
}

export function artistName(artists: Artist[], artistId: number) {
  return artists.find((artist) => artist.id === artistId)?.name || `Artist #${artistId}`;
}

export function isFinalEvent(event: Event) {
  return event.status === "confirmed" || event.status === "approved";
}

export function isOpenEvent(event: Event) {
  return event.status === "pending";
}
