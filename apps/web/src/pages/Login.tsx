import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { login } from "../api/endpoints";
import { AuthCard } from "../components/AuthCard";
import { useDialog } from "../components/DialogProvider";
import { Field } from "../components/Field";
import { describeError } from "../lib/errorText";

interface FormValues {
  username: string;
  password: string;
}

export default function Login() {
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<FormValues>();
  const { show } = useDialog();
  const navigate = useNavigate();
  const qc = useQueryClient();

  async function onSubmit(values: FormValues) {
    if (!values.username.trim()) return setError("username", { message: "Enter your username" });
    if (!values.password) return setError("password", { message: "Enter your password" });
    try {
      await login({ username: values.username, password: values.password });
      qc.clear();
      navigate("/dashboard");
    } catch (err) {
      const d = describeError(err);
      await show({ tone: "error", title: d.title, lines: d.message ? [d.message] : [], primaryLabel: "OK" });
    }
  }

  return (
    <AuthCard title="Online banking" subtitle="Log in to your account">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Field label="Username" htmlFor="username" error={errors.username?.message}>
          <input id="username" autoComplete="username" {...register("username")} />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password?.message}>
          <input id="password" type="password" autoComplete="current-password" {...register("password")} />
        </Field>
        <button type="submit" className="btn btn-primary btn-block" disabled={isSubmitting}>
          Log in
        </button>
      </form>
      <p className="auth-switch">
        New here? <Link to="/open-account">Open an account</Link>
      </p>
    </AuthCard>
  );
}
