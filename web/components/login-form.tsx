"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { type FormEvent, useState } from "react"
import { MotionConfig, motion } from "motion/react"
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { authClient } from "@/lib/auth-client"
import { withNextParam } from "@/lib/auth-redirect"
import { cn } from "@/lib/utils"

const ease = [0.16, 1, 0.3, 1] as const

const labelClass =
  "font-mono text-[10px] font-medium tracking-[0.12em] text-graphite/65 uppercase"

const inputClass =
  "h-11 w-full rounded-[4px] border-steel bg-timetable px-3.5 text-[15px] text-graphite placeholder:text-graphite/35 focus-visible:border-signal focus-visible:ring-2 focus-visible:ring-signal/20 aria-invalid:border-destructive aria-invalid:ring-destructive/15 dark:bg-timetable dark:disabled:bg-concourse"

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-timetable"

export function LoginForm({ next }: { next: string }) {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const returningToPage = next !== "/dashboard"

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!email.trim() || !password) {
      setError("Enter your email and password to continue.")
      return
    }

    setError(null)
    setSubmitting(true)

    const { error: signInError } = await authClient.signIn.email({
      email: email.trim(),
      password,
    })

    if (signInError) {
      const code = signInError.code ?? ""

      if (code === "BANNED_USER") {
        setError("This account is disabled. Contact an admin for access.")
      } else if (code === "TOO_MANY_REQUESTS") {
        setError("Too many attempts. Wait a moment and try again.")
      } else {
        setError("Email or password is incorrect.")
      }

      setSubmitting(false)
      return
    }

    router.replace(next)
    router.refresh()
  }

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease }}
        className="mx-auto w-full max-w-[440px]"
      >
        <div className="overflow-hidden rounded-[10px] border border-steel bg-timetable shadow-[0_30px_70px_-46px_rgba(17,28,40,0.6)]">
          <div aria-hidden="true" className="h-[3px] bg-signal" />

          <div className="px-6 py-8 sm:px-8 sm:py-9">
            <p className="font-mono text-[10px] font-medium tracking-[0.14em] text-signal uppercase">
              Account / Sign in
            </p>
            <h1 className="mt-2 text-[28px] leading-tight font-semibold tracking-[-0.03em] text-graphite">
              Welcome back.
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-graphite/60">
              Sign in to reach your bookings and your role&rsquo;s workspace.
            </p>

            {returningToPage ? (
              <p className="mt-5 flex items-start gap-2 rounded-[6px] border border-signal/20 bg-signal-soft px-3 py-2.5 text-[12px] leading-relaxed text-graphite/75">
                <ArrowRight
                  aria-hidden="true"
                  className="mt-0.5 size-3.5 shrink-0 text-signal"
                  strokeWidth={2}
                />
                <span>
                  Sign in to continue to{" "}
                  <span className="font-mono text-[11px] font-medium text-graphite">
                    {next}
                  </span>
                  .
                </span>
              </p>
            ) : null}

            <form noValidate onSubmit={onSubmit} className="mt-7 space-y-5">
              <div>
                <Label htmlFor="email" className={labelClass}>
                  Email address
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoFocus
                  required
                  value={email}
                  disabled={submitting}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setError(null)
                  }}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "login-error" : undefined}
                  placeholder="you@example.com"
                  className={cn(inputClass, "mt-2")}
                />
              </div>

              <div>
                <Label htmlFor="password" className={labelClass}>
                  Password
                </Label>
                <div className="relative mt-2">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    disabled={submitting}
                    onChange={(event) => {
                      setPassword(event.target.value)
                      setError(null)
                    }}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? "login-error" : undefined}
                    placeholder="Your password"
                    className={cn(inputClass, "pr-11")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className={cn(
                      "absolute top-1/2 right-1 flex size-9 -translate-y-1/2 items-center justify-center rounded-[4px] text-graphite/45 transition-colors hover:bg-concourse hover:text-rail",
                      focusRing
                    )}
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {error ? (
                <p
                  id="login-error"
                  role="alert"
                  className="flex items-start gap-2 rounded-[4px] border border-destructive/20 bg-destructive/5 px-3 py-2 text-[12px] leading-relaxed text-destructive"
                >
                  <AlertCircle
                    aria-hidden="true"
                    className="mt-0.5 size-3.5 shrink-0"
                  />
                  {error}
                </p>
              ) : null}

              <Button
                type="submit"
                variant="rail"
                disabled={submitting}
                className="h-11 w-full gap-2 rounded-[4px] text-[14px] font-semibold"
              >
                {submitting ? (
                  <>
                    <Loader2
                      aria-hidden="true"
                      className="size-4 animate-spin"
                    />
                    Signing in&hellip;
                  </>
                ) : (
                  <>
                    <LogIn aria-hidden="true" className="size-4" />
                    Sign in
                  </>
                )}
              </Button>
            </form>

            <p className="mt-6 border-t border-steel-soft pt-5 text-[13px] text-graphite/60">
              New to RailExpress?{" "}
              <Link
                href={withNextParam("/register", next)}
                className={cn(
                  "rounded-[2px] font-semibold text-rail underline-offset-4 transition-colors hover:text-signal hover:underline",
                  focusRing
                )}
              >
                Create a passenger account
              </Link>
            </p>
          </div>
        </div>

        <p className="mt-4 text-center font-mono text-[9px] tracking-[0.1em] text-graphite/40 uppercase">
          Passenger signup is self-service · Staff access is provisioned by an
          admin
        </p>
      </motion.div>
    </MotionConfig>
  )
}
