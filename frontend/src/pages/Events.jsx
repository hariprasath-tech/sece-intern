import { useEffect, useState } from "react";
import api, { errorMessage } from "../api";
import socket from "../socket";
import EventCard from "../components/EventCard";

const CATEGORIES = ["", "movie", "concert", "sports", "theatre", "other"];

const Events = () => {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await api.get("/api/events", { params: { q: q || undefined, category: category || undefined, page } });
        setData(data);
        setError("");
      } catch (e) { setError(errorMessage(e, "Unable to load events.")); }
      finally { setLoading(false); }
    }, 250); // debounce search
    return () => clearTimeout(timer);
  }, [q, category, page]);

  // Live seat counts for the cards on screen
  useEffect(() => {
    const onSeats = ({ eventId, availableSeats }) =>
      setData((d) => ({ ...d, items: d.items.map((e) => (e._id === eventId ? { ...e, availableSeats } : e)) }));
    socket.on("event:seats-updated", onSeats);
    return () => socket.off("event:seats-updated", onSeats);
  }, []);

  useEffect(() => {
    const ids = data.items.map((e) => e._id);
    const watch = () => ids.forEach((id) => socket.emit("event:watch", id));
    watch();
    socket.on("connect", watch);
    return () => { socket.off("connect", watch); ids.forEach((id) => socket.emit("event:unwatch", id)); };
  }, [data.items.map((e) => e._id).join(",")]);

  return (
    <>
      <h1 className="text-2xl font-semibold text-indigo-700">Upcoming events</h1>
      <div className="my-5 flex flex-wrap gap-3">
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search events…" className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2" />
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="rounded-md border border-slate-300 px-3 py-2 capitalize">
          {CATEGORIES.map((c) => <option key={c} value={c}>{c || "All categories"}</option>)}
        </select>
      </div>
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {loading ? <p className="text-slate-500">Loading events…</p>
        : data.items.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.items.map((e) => <EventCard key={e._id} event={e} />)}</div>
        : <p className="text-slate-500">No events found.</p>}
      {data.pages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-md border px-3 py-1.5 disabled:opacity-40">Previous</button>
          <span className="text-sm text-slate-500">Page {page} of {data.pages}</span>
          <button disabled={page >= data.pages} onClick={() => setPage(page + 1)} className="rounded-md border px-3 py-1.5 disabled:opacity-40">Next</button>
        </div>
      )}
    </>
  );
};

export default Events;
