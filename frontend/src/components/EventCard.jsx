import { Link } from "react-router";

export const formatDate = (d) => new Date(d).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
export const money = (n) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(n);

const EventCard = ({ event }) => (
  <Link to={`/events/${event._id}`} className="block rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-400">
    <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold capitalize text-indigo-700">{event.category}</span>
    <h3 className="mt-3 text-lg font-semibold text-slate-900">{event.title}</h3>
    <p className="text-sm text-slate-500">{event.venue}</p>
    <p className="mt-1 text-sm text-slate-500">{formatDate(event.startsAt)}</p>
    <div className="mt-4 flex items-center justify-between">
      <span className="font-bold text-indigo-700">{money(event.price)}</span>
      <span className={`text-sm font-semibold ${event.availableSeats ? "text-emerald-700" : "text-red-600"}`}>
        {event.availableSeats ? `${event.availableSeats} seats left` : "Sold out"}
      </span>
    </div>
  </Link>
);

export default EventCard;
