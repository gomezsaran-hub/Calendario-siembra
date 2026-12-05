"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "login" | "register" | "forgot-password";

function getSafeNextPath(nextPath: string | undefined, locale: "es" | "en") {
  return nextPath?.startsWith("/") && !nextPath.startsWith("//")
    ? nextPath
    : `/${locale}/comunidad`;
}

function getAuthRedirect(locale: "es" | "en") {
  const callback = new URL("/auth/callback", window.location.origin);
  callback.searchParams.set("next", `/auth/welcome?locale=${locale}`);
  return callback.toString();
}

export function AuthForm({
  mode,
  locale,
  nextPath,
}: {
  mode: AuthMode;
  locale: "es" | "en";
  nextPath?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const title =
    mode === "login"
      ? "Bienvenido de nuevo"
      : mode === "register"
        ? "Únete a la comunidad"
        : "Recupera tu contraseña";

  async function submitPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setMessage(null);

    try {
      const supabase = createClient();
      if (mode === "register") {
        const { data, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: username.trim() ? { username: username.trim() } : {},
            emailRedirectTo: getAuthRedirect(locale),
          },
        });
        if (authError) throw authError;
        if (data.session) {
          router.refresh();
          router.push(`/auth/welcome?locale=${locale}`);
          return;
        }
        setMessage("Revisa tu correo para confirmar el registro y continuar.");
      } else if (mode === "forgot-password") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: new URL(
            `/auth/callback?next=${encodeURIComponent(`/auth/nueva-contrasena?locale=${locale}`)}`,
            window.location.origin,
          ).toString(),
        });
        if (authError) throw authError;
        setMessage("Si la cuenta existe, recibirás un correo con los pasos para recuperar el acceso.");
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        router.refresh();
        router.push(getSafeNextPath(nextPath, locale));
      }
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "No se pudo completar la solicitud.");
    } finally {
      setPending(false);
    }
  }

  async function sendMagicLink() {
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: getAuthRedirect(locale),
        },
      });
      if (authError) throw authError;
      setMessage("Te enviamos un enlace de acceso por correo.");
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "No se pudo enviar el enlace.");
    } finally {
      setPending(false);
    }
  }

  async function signInWithGoogle() {
    setPending(true);
    setError(null);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: getAuthRedirect(locale),
        },
      });
      if (authError) throw authError;
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "No se pudo iniciar sesión con Google.");
      setPending(false);
    }
  }

  return (
    <section className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-xl sm:p-8">
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-primary">Siembra Lunar</p>
      <h1 className="mt-2 font-serif text-3xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Comparte aprendizajes y cultiva con una comunidad que crece contigo.
      </p>

      <form className="mt-6 space-y-4" onSubmit={submitPassword}>
        {mode === "register" && (
          <label className="block space-y-1 text-sm font-semibold">
            Nombre de usuario (opcional)
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              maxLength={32}
              className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal"
            />
          </label>
        )}
        <label className="block space-y-1 text-sm font-semibold">
          Correo electrónico
          <input
            required
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal"
          />
        </label>
        {mode !== "forgot-password" && (
          <label className="block space-y-1 text-sm font-semibold">
            Contraseña
            <input
              required
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal"
            />
          </label>
        )}
        <button
          disabled={pending}
          className="h-11 w-full rounded-full bg-primary px-4 font-bold text-primary-foreground disabled:opacity-60"
        >
          {pending ? "Procesando…" : mode === "register" ? "Crear cuenta" : mode === "forgot-password" ? "Enviar instrucciones" : "Iniciar sesión"}
        </button>
      </form>

      {mode === "login" && (
        <div className="mt-3 grid gap-2">
          <button type="button" disabled={pending || !email} onClick={() => void sendMagicLink()} className="h-11 rounded-full border border-border font-semibold disabled:opacity-50">
            Enviarme un enlace mágico
          </button>
          <button type="button" disabled={pending} onClick={() => void signInWithGoogle()} className="h-11 rounded-full border border-border font-semibold disabled:opacity-50">
            Continuar con Google
          </button>
        </div>
      )}

      {error && <p role="alert" className="mt-4 text-sm font-semibold text-red-700">{error}</p>}
      {message && <p role="status" className="mt-4 text-sm font-semibold text-primary">{message}</p>}
      <nav className="mt-6 flex flex-wrap justify-between gap-3 text-sm font-semibold text-primary">
        {mode !== "login" && <Link href={`/auth/login?locale=${locale}`}>Iniciar sesión</Link>}
        {mode !== "register" && <Link href={`/auth/registro?locale=${locale}`}>Crear cuenta</Link>}
        {mode === "login" && <Link href={`/auth/olvide-contrasena?locale=${locale}`}>Olvidé mi contraseña</Link>}
      </nav>
    </section>
  );
}
