import { useState } from "react";

import { ApiError, loginAdmin } from "../lib/adminApi";

type AdminLoginPageProps = {
  onAuthenticated: (token: string) => void;
};

export function AdminLoginPage({ onAuthenticated }: AdminLoginPageProps) {
  const [email, setEmail] = useState("admin@ethereal-traveler.com");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const response = await loginAdmin(email, password);
      onAuthenticated(response.access_token);
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Unable to reach the admin authentication service.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-background text-on-background">
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -left-[10%] -top-[10%] h-[60%] w-[60%] rounded-full bg-primary-container opacity-20 blur-[120px]" />
        <div className="absolute right-0 top-[15%] h-[40%] w-[35%] rounded-full bg-tertiary-container opacity-10 blur-[100px]" />
      </div>

      <header className="relative z-10 px-8 py-6">
        <nav className="mx-auto flex w-full max-w-7xl items-center justify-between">
          <div>
            <div className="text-2xl font-bold tracking-tight text-cyan-900">Aero Admin</div>
            <p className="mt-1 text-xs font-semibold uppercase tracking-[0.24em] text-on-surface-variant">
              Ethereal Traveler Portal
            </p>
          </div>
          <a
            className="hidden text-sm font-medium text-cyan-800 transition-colors hover:text-cyan-600 md:inline-flex"
            href="/"
          >
            Back to portal
          </a>
        </nav>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-xl border border-outline-variant/10 bg-surface-container-lowest/80 p-8 shadow-[0_12px_32px_-8px_rgba(42,52,58,0.08)] backdrop-blur-xl md:p-10">
          <div className="mb-10 text-center">
            <h1 className="text-3xl font-extrabold tracking-tight text-on-background">
              Admin Access
            </h1>
            <p className="mt-2 text-sm font-medium uppercase tracking-[0.24em] text-on-surface-variant">
              The Ethereal Traveler control room
            </p>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label
                className="mb-2 block px-1 text-xs font-bold uppercase tracking-[0.22em] text-on-surface-variant"
                htmlFor="admin-email"
              >
                Email Address
              </label>
              <input
                className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-low px-4 py-3 text-on-surface outline-none transition-all duration-300 focus:border-primary focus:ring-2 focus:ring-primary/20"
                id="admin-email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="admin@ethereal-traveler.com"
                required
                type="email"
                value={email}
              />
            </div>

            <div>
              <label
                className="mb-2 block px-1 text-xs font-bold uppercase tracking-[0.22em] text-on-surface-variant"
                htmlFor="admin-password"
              >
                Password
              </label>
              <input
                className="w-full rounded-lg border border-outline-variant/20 bg-surface-container-low px-4 py-3 text-on-surface outline-none transition-all duration-300 focus:border-primary focus:ring-2 focus:ring-primary/20"
                id="admin-password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                required
                type="password"
                value={password}
              />
            </div>

            {errorMessage ? (
              <div className="rounded-lg bg-error-container/20 px-4 py-3 text-sm font-medium text-on-error-container">
                {errorMessage}
              </div>
            ) : null}

            <button
              className="w-full rounded-lg bg-primary py-4 font-bold text-on-primary shadow-lg shadow-primary/20 transition-all hover:bg-primary-dim active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting ? "Signing in..." : "Login"}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-sm font-medium text-primary">
              Use your configured admin credentials to continue.
            </p>
          </div>
        </div>
      </main>

      <footer className="relative z-10 px-8 py-10">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 text-xs uppercase tracking-[0.2em] text-on-surface-variant md:flex-row md:items-center md:justify-between">
          <p>Secured by Aero Global Authentication</p>
          <div className="flex gap-6">
            <a className="transition-colors hover:text-cyan-700" href="http://localhost:8000/docs" rel="noreferrer" target="_blank">
              API Docs
            </a>
            <a className="transition-colors hover:text-cyan-700" href="/">
              Portal
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
