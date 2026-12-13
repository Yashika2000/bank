import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { signupSchema } from "@bank/shared";
import { signup } from "../api/endpoints";
import { AuthCard } from "../components/AuthCard";
import { useDialog } from "../components/DialogProvider";
import { Field } from "../components/Field";
import { describeError } from "../lib/errorText";

interface FormValues {
  fullName: string;
  username: string;
  password: string;
  confirmPassword: string;
}

export default function OpenAccount() {
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<FormValues>();
  const { show } = useDialog();
  const navigate = useNavigate();
  const qc = useQueryClient();

  async function onSubmit(values: FormValues) {
    if (values.password !== values.confirmPassword) {
      setError("confirmPassword", { message: "Passwords do not match" });
      return;
    }
    // The same rules the server uses (shared package), checked here first for fast feedback.
    const parsed = signupSchema.safeParse({
      fullName: values.fullName,
      username: values.username,
      password: values.password,
    });
    if (!parsed.success) {
      const fields = parsed.error.flatten().fieldErrors;
      (["fullName", "username", "password"] as const).forEach((name) => {
        const message = fields[name]?.[0];
        if (message) setError(name, { message });
      });
      return;
    }
    try {
      await signup(parsed.data);
      qc.clear();
      navigate("/dashboard");
    } catch (err) {
      const d = describeError(err);
      await show({ tone: "error", title: d.title, lines: d.message ? [d.message] : [], primaryLabel: "OK" });
    }
  }

  return (
    <AuthCard title="Open your account" subtitle="You will get a branch and account number">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Field label="Full name" htmlFor="fullName" error={errors.fullName?.message}>
          <input id="fullName" autoComplete="name" {...register("fullName")} />
        </Field>
        <Field label="Username" htmlFor="username" error={errors.username?.message}>
          <input id="username" autoComplete="username" {...register("username")} />
        </Field>
        <Field label="Password" htmlFor="password" hint="At least 10 characters" error={errors.password?.message}>
          <input id="password" type="password" autoComplete="new-password" {...register("password")} />
        </Field>
        <Field label="Confirm password" htmlFor="confirmPassword" error={errors.confirmPassword?.message}>
          <input id="confirmPassword" type="password" autoComplete="new-password" {...register("confirmPassword")} />
        </Field>
        <button type="submit" className="btn btn-primary btn-block" disabled={isSubmitting}>
          Open account
        </button>
      </form>
      <p className="auth-switch">
        Already a customer? <Link to="/login">Log in</Link>
      </p>
    </AuthCard>
  );
}
