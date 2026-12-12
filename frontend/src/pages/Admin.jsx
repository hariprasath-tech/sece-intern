import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import api, { errorMessage } from "../api";
import { formatDate, money } from "../components/EventCard";

const schema = z.object({
  title: z.string().trim().min(3, "Title is too short."),
  venue: z.string().trim().min(2, "Venue is required."),
  category: z.enum(["movie", "concert", "sports", "theatre", "other"]),
  startsAt: z.string().min(1, "Choose a date and time."),
  price: z.coerce.number().min(0, "Price cannot be negative."),
  totalSeats: z.coerce.number().int().min(1, "At least 1 seat."),
  description: z.string().max(2000).optional(),
});

const Admin = () => {
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [message, setMessage] = useState("");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { category: "other" } });

  const load = async () => {
    try {
      const [s, b] = await Promise.all([api.get("/api/admin/stats"), api.get("/api/admin/bookings")]);
      setStats(s.data); setBookings(b.data);
    } catch (e) { setMessage(errorMessage(e)); }
  };
  useEffect(() => { load(); }, []);

  const onSubmit = async (form) => {
    setMessage("");
    try {
      await api.post("/api/events", { ...form, startsAt: new Date(form.startsAt).toISOString() });
      reset(); setMessage("Event created."); load();
    } catch (e) { setMessage(errorMessage(e, "Unable to create event.")); }
  };

  const input = "mt-1 w-full rounded-md border border-slate-300 px-3 py-2";
  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold text-indigo-700">Admin dashboard</h1>
      {stats && (
        <div className="mb-8 grid gap-4 sm:grid-cols-4">
          {[["Users", stats.users], ["Events", stats.events], ["Bookings", stats.bookings], ["Revenue", money(stats.revenue)]].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-sm text-slate-500">{k}</p><p className="text-xl font-bold text-indigo-700">{v}</p></div>
          ))}
        </div>
      )}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mb-8 grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">Create event</h2>
        {message && <p role="status" className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-800 sm:col-span-2">{message}</p>}
        <label className="text-sm font-semibold">Title<input className={input} {...register("title")} /><span className="text-xs text-red-600">{errors.title?.message}</span></label>
        <label className="text-sm font-semibold">Venue<input className={input} {...register("venue")} /><span className="text-xs text-red-600">{errors.venue?.message}</span></label>
        <label className="text-sm font-semibold">Category
          <select className={input} {...register("category")}>{["movie", "concert", "sports", "theatre", "other"].map((c) => <option key={c}>{c}</option>)}</select>
        </label>
        <label className="text-sm font-semibold">Date & time<input type="datetime-local" className={input} {...register("startsAt")} /><span className="text-xs text-red-600">{errors.startsAt?.message}</span></label>
        <label className="text-sm font-semibold">Price (₹)<input type="number" step="0.01" className={input} {...register("price")} /><span className="text-xs text-red-600">{errors.price?.message}</span></label>
        <label className="text-sm font-semibold">Total seats<input type="number" className={input} {...register("totalSeats")} /><span className="text-xs text-red-600">{errors.totalSeats?.message}</span></label>
        <label className="text-sm font-semibold sm:col-span-2">Description<textarea rows={3} className={input} {...register("description")} /></label>
        <button disabled={isSubmitting} className="rounded-lg bg-indigo-600 py-2.5 font-bold text-white sm:col-span-2">Create event</button>
      </form>
      <h2 className="mb-3 font-semibold">Recent bookings</h2>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500"><tr>{["Ref", "User", "Event", "Seats", "Total", "Status", "Booked"].map((h) => <th key={h} className="px-4 py-2">{h}</th>)}</tr></thead>
          <tbody>{bookings.map((b) => (
            <tr key={b._id} className="border-t"><td className="px-4 py-2">{b.reference}</td><td className="px-4 py-2">{b.user?.email}</td><td className="px-4 py-2">{b.event?.title}</td><td className="px-4 py-2">{b.seats}</td><td className="px-4 py-2">{money(b.totalPrice)}</td><td className="px-4 py-2">{b.status}</td><td className="px-4 py-2">{formatDate(b.createdAt)}</td></tr>
          ))}</tbody>
        </table>
      </div>
    </>
  );
};

export default Admin;
