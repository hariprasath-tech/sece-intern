import { useEffect, useState } from "react";
import api, { errorMessage } from "../api";
import { formatDate, money } from "../components/EventCard";

const MyBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () =>
    api.get("/api/bookings/mine").then(({ data }) => setBookings(data)).catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const cancel = async (id) => {
    if (!window.confirm("Cancel this booking?")) return;
    try { await api.patch(`/api/bookings/${id}/cancel`); await load(); }
    catch (e) { setError(errorMessage(e, "Unable to cancel.")); }
  };

  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold text-indigo-700">My bookings</h1>
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {loading ? <p className="text-slate-500">Loading…</p> : !bookings.length ? <p className="text-slate-500">No bookings yet.</p> : (
        <div className="grid gap-4">
          {bookings.map((b) => (
            <article key={b._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5">
              <div>
                <p className="text-xs font-bold tracking-wider text-slate-500">{b.reference}</p>
                <h3 className="font-semibold text-slate-900">{b.event?.title ?? "Event removed"}</h3>
                <p className="text-sm text-slate-500">{b.event && formatDate(b.event.startsAt)} · {b.seats} seat(s) · {money(b.totalPrice)}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${b.status === "confirmed" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{b.status}</span>
                {b.status === "confirmed" && <button onClick={() => cancel(b._id)} className="rounded-md border border-red-500 px-3 py-1.5 text-sm font-semibold text-red-600">Cancel</button>}
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
};

export default MyBookings;
