import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import api, { errorMessage } from "../api";
import socket from "../socket";
import { formatDate, money } from "../components/EventCard";

const EventDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [seats, setSeats] = useState(1);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    api.get(`/api/events/${id}`).then(({ data }) => setEvent(data)).catch((e) => setError(errorMessage(e, "Event not found.")));
  }, [id]);

  useEffect(() => {
    const watch = () => socket.emit("event:watch", id);
    const onSeats = (p) => p.eventId === id && setEvent((e) => (e ? { ...e, availableSeats: p.availableSeats } : e));
    watch();
    socket.on("connect", watch);
    socket.on("event:seats-updated", onSeats);
    return () => { socket.off("connect", watch); socket.off("event:seats-updated", onSeats); socket.emit("event:unwatch", id); };
  }, [id]);

  const book = async () => {
    setBooking(true); setError("");
    try {
      await api.post("/api/bookings", { eventId: id, seats });
      navigate("/bookings");
    } catch (e) { setError(errorMessage(e, "Booking failed.")); }
    finally { setBooking(false); }
  };

  if (!event) return error ? <p role="alert" className="text-red-700">{error}</p> : <p className="text-slate-500">Loading…</p>;

  const max = Math.min(6, event.availableSeats);
  const open = event.status === "published" && new Date(event.startsAt) > new Date() && event.availableSeats > 0;

  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <Link to="/" className="text-sm font-semibold text-indigo-700">← All events</Link>
      <h1 className="mt-3 text-2xl font-semibold text-slate-900">{event.title}</h1>
      <p className="text-slate-500">{event.venue} · {formatDate(event.startsAt)}</p>
      {event.description && <p className="mt-4 whitespace-pre-line text-slate-700">{event.description}</p>}
      <p className="mt-5 text-lg font-bold text-indigo-700">{money(event.price)} <span className="text-sm font-normal text-slate-500">per seat</span></p>
      <p className={`text-sm font-semibold ${event.availableSeats ? "text-emerald-700" : "text-red-600"}`} aria-live="polite">
        {event.availableSeats ? `${event.availableSeats} seats left (live)` : "Sold out"}
      </p>
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {open && (
        <div className="mt-6 flex items-end gap-4 border-t pt-5">
          <label className="text-sm font-semibold">Seats
            <select value={seats} onChange={(e) => setSeats(Number(e.target.value))} className="mt-1 block rounded-md border border-slate-300 px-3 py-2">
              {Array.from({ length: max }, (_, i) => i + 1).map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
          <p className="pb-2 text-sm text-slate-600">Estimated total: <b>{money(event.price * seats)}</b></p>
          <button onClick={book} disabled={booking} className="ml-auto rounded-lg bg-indigo-600 px-5 py-2.5 font-bold text-white disabled:opacity-60">{booking ? "Booking…" : "Book now"}</button>
        </div>
      )}
    </div>
  );
};

export default EventDetails;
