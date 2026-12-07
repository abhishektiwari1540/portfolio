import { useState } from "react";
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck } from "lucide-react";

function checkPasswordRules(pw) {
  return [
    { label: "At least 12 characters", met: pw.length >= 12 },
    { label: "Contains uppercase (A-Z)", met: /[A-Z]/.test(pw) },
    { label: "Contains lowercase (a-z)", met: /[a-z]/.test(pw) },
    {
      label: "Contains number or symbol",
      met: /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pw),
    },
  ];
}

export function AdminAuthVault({
  mode = "login",
  usernameDefault = "abhishek",
  onLogin,
  onChangePassword,
  error = "",
  busy = false,
}) {
  const [username, setUsername] = useState(usernameDefault);
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState("");

  const rules = checkPasswordRules(newPassword);
  const displayError = localError || error;

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");
    if (!username.trim() || !password) {
      setLocalError("Enter both username and password.");
      return;
    }
    await onLogin({ username: username.trim(), password });
  };

  const handleRotationSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");
    if (!currentPassword || !newPassword) {
      setLocalError("All password fields are required.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setLocalError("New password and confirmation do not match.");
      return;
    }
    if (rules.some((r) => !r.met)) {
      setLocalError("Please satisfy all password strength requirements.");
      return;
    }
    await onChangePassword({ currentPassword, newPassword });
  };

  return (
    <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-12">
      <div className="glass-panel w-full max-w-md rounded-3xl p-8 md:p-10">
        <div className="mb-7 flex items-center gap-3.5">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15"
            style={{
              background:
                "linear-gradient(135deg, color-mix(in srgb, var(--glass-primary) 26%, transparent), color-mix(in srgb, var(--glass-secondary) 22%, transparent))",
            }}
          >
            {mode === "force-change" ? (
              <KeyRound className="h-5 w-5 text-white" />
            ) : (
              <Lock className="h-5 w-5 text-white" />
            )}
          </div>
          <div>
            <p className="font-mono-alt text-[10px] uppercase tracking-[0.28em] text-slate-400">
              Abhishek Tiwari Telemetry
            </p>
            <h1 className="display mt-0.5 text-2xl font-semibold tracking-tight text-white">
              {mode === "force-change"
                ? "Mandatory Password Rotation"
                : "Admin Vault"}
            </h1>
          </div>
        </div>

        {displayError && (
          <div
            role="alert"
            className="mb-5 rounded-2xl border border-rose-400/35 bg-rose-500/12 px-4 py-3 text-xs text-rose-200 backdrop-blur-md"
          >
            {displayError}
          </div>
        )}

        {mode === "login" ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-username"
                className="font-mono-alt mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-slate-300"
              >
                Username
              </label>
              <input
                id="admin-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="glass-input w-full rounded-xl px-4 py-3 text-sm"
                placeholder="abhishek"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="font-mono-alt mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-slate-300"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPw ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="glass-input w-full rounded-xl px-4 py-3 pr-11 text-sm"
                  placeholder="Enter seeded or rotated password"
                />
                <button
                  type="button"
                  aria-label={showPw ? "Mask secret" : "Reveal secret"}
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition-colors hover:text-white"
                >
                  {showPw ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-slate-950 transition-all hover:brightness-110 disabled:opacity-60"
              style={{
                background:
                  "linear-gradient(135deg, var(--glass-primary), var(--glass-secondary))",
              }}
            >
              <ShieldCheck className="h-4 w-4" />
              {busy ? "Verifying Vault..." : "Unlock Command Center"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRotationSubmit} className="space-y-4">
            <p className="rounded-2xl border border-amber-300/25 bg-amber-400/10 px-4 py-3 text-xs leading-relaxed text-amber-100">
              This account signed in with the initial seeded password. Set a new
              personal password to unlock live analytics.
            </p>

            <div>
              <label
                htmlFor="current-seeded-pw"
                className="font-mono-alt mb-1.5 block text-[11px] uppercase tracking-[0.18em] text-slate-300"
              >
                Current Seeded Password
              </label>
              <input
                id="current-seeded-pw"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="new-strong-pw"
                className="font-mono-alt mb-1.5 block text-[11px] uppercase tracking-[0.18em] text-slate-300"
              >
                New Strong Password
              </label>
              <input
                id="new-strong-pw"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-new-pw"
                className="font-mono-alt mb-1.5 block text-[11px] uppercase tracking-[0.18em] text-slate-300"
              >
                Confirm New Password
              </label>
              <input
                id="confirm-new-pw"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-black/20 p-3 text-[11px]">
              {rules.map((r) => (
                <span
                  key={r.label}
                  className={r.met ? "text-emerald-300" : "text-slate-400"}
                >
                  {r.met ? "✓ " : "○ "}
                  {r.label}
                </span>
              ))}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-slate-950 transition-all hover:brightness-110 disabled:opacity-60"
              style={{
                background:
                  "linear-gradient(135deg, var(--glass-primary), var(--glass-secondary))",
              }}
            >
              {busy ? "Rotating Key..." : "Update & Enter Dashboard"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
