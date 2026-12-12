import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import api, { errorMessage } from "../api";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "At least 8 characters.")
    .regex(/[a-z]/, "Add a lowercase letter.").regex(/[A-Z]/, "Add an uppercase letter.").regex(/\d/, "Add a number."),
  confirm: z.string(),
}).refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match." });

const Field = ({ label, error, ...props }) => (
  <label className="text-sm font-semibold">{label}
    <input {...props} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
    {error && <span className="text-xs text-red-600">{error.message}</span>}
  </label>
);

const Register = () => {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async ({ name, email, password }) => {
    setServerError("");
    try {
      await api.post("/api/auth/register", { name, email, password });
      navigate("/login", { replace: true });
    } catch (error) {
      setServerError(errorMessage(error, "Unable to create account."));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
      <h2 className="text-xl font-semibold text-slate-900">Create account</h2>
      {serverError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{serverError}</p>}
      <Field label="Name" autoComplete="name" error={errors.name} {...register("name")} />
      <Field label="Email" type="email" autoComplete="email" error={errors.email} {...register("email")} />
      <Field label="Password" type="password" autoComplete="new-password" error={errors.password} {...register("password")} />
      <Field label="Confirm password" type="password" autoComplete="new-password" error={errors.confirm} {...register("confirm")} />
      <button disabled={isSubmitting} className="rounded-lg bg-indigo-600 py-2.5 font-bold text-white disabled:opacity-60">{isSubmitting ? "Creating…" : "Register"}</button>
      <p className="text-center text-sm text-slate-500">Already registered? <Link to="/login" className="font-semibold text-indigo-700">Log in</Link></p>
    </form>
  );
};

export default Register;
