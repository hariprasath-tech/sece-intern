import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import api, { errorMessage } from "../api";
import { saveSession } from "../auth";

const schema = z.object({
  email: z.string().trim().min(1, "Email is required.").email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (form) => {
    setServerError("");
    try {
      const { data } = await api.post("/api/auth/login", form);
      saveSession(data);
      navigate(location.state?.from?.pathname ?? "/", { replace: true });
    } catch (error) {
      setServerError(errorMessage(error, "Unable to log in."));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
      <h2 className="text-xl font-semibold text-slate-900">Log in</h2>
      {serverError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{serverError}</p>}
      <label className="text-sm font-semibold">Email
        <input type="email" autoComplete="email" {...register("email")} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
        {errors.email && <span className="text-xs text-red-600">{errors.email.message}</span>}
      </label>
      <label className="text-sm font-semibold">Password
        <input type="password" autoComplete="current-password" {...register("password")} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
        {errors.password && <span className="text-xs text-red-600">{errors.password.message}</span>}
      </label>
      <button disabled={isSubmitting} className="rounded-lg bg-indigo-600 py-2.5 font-bold text-white disabled:opacity-60">{isSubmitting ? "Signing in…" : "Log in"}</button>
      <p className="text-center text-sm text-slate-500">New here? <Link to="/register" className="font-semibold text-indigo-700">Create an account</Link></p>
    </form>
  );
};

export default Login;
