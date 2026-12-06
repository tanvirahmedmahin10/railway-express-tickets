"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { type FormEvent, useEffect, useState } from "react"
import { AnimatePresence, MotionConfig, motion } from "motion/react"
import {
  AlertCircle,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
} from "lucide-react"

import { authClient } from "@/lib/auth-client"
import { withNextParam } from "@/lib/auth-redirect"
import { cn } from "@/lib/utils"

type FieldName = "name" | "email" | "password"
type FieldErrors = Partial<Record<FieldName, string>>

const ease = [0.16, 1, 0.3, 1] as const

const container = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.07, delayChildren: 0.08 },
  },
}

const item = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease },
  },
}

const labelClass =
  "font-mono text-[10px] font-medium tracking-[0.12em] text-graphite/65 uppercase"

const inputClass =
  "h-12 w-full rounded-[4px] border border-steel bg-timetable px-3.5 text-[15px] text-graphite outline-none transition-colors placeholder:text-graphite/35 focus:border-signal focus:ring-2 focus:ring-signal/20 aria-invalid:border-destructive aria-invalid:focus:border-destructive aria-invalid:focus:ring-destructive/15"

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-timetable"

function validate(values: { name: string; email: string; password: string }) {
  const errors: FieldErrors = {}
  const name = values.name.trim()

  if (name.length < 2 || name.length > 100) {
    errors.name = "Enter your full name (2–100 characters)."
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Enter a valid email address."
  }

  if (values.password.length < 8) {
    errors.password = "Use at least 8 characters."
  }

  return errors
}

export function RegisterForm({ next = "/" }: { next?: string }) {
  const router = useRouter()
  const returningToPage = next !== "/"
  const loginHref = withNextParam("/login", next)

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [duplicateEmail, setDuplicateEmail] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [created, setCreated] = useState(false)

  useEffect(() => {
    if (!created) {
      return
    }

    const timer = window.setTimeout(() => {
      router.replace(next)
      router.refresh()
    }, 900)

    return () => window.clearTimeout(timer)
  }, [created, next, router])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const errors = validate({ name, email, password })
    setFieldErrors(errors)
    setFormError(null)
    setDuplicateEmail(false)

    if (Object.keys(errors).length > 0) {
      return
    }

    setSubmitting(true)

    const { error } = await authClient.signUp.email({
      name: name.trim(),
      email: email.trim(),
      password,
    })
  
    if (error) {
      const code = error.code ?? ""

      if (
        code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" ||
        code === "USER_ALREADY_EXISTS"
      ) {
        setFieldErrors({
          email: "An account already uses this email address.",
        })
        setDuplicateEmail(true)
      } else if (code === "INVALID_EMAIL") {
        setFieldErrors({ email: "Enter a valid email address." })
      } else if (code === "PASSWORD_TOO_SHORT") {
        setFieldErrors({ password: "Use at least 8 characters." })
      } else if (code === "PASSWORD_TOO_LONG") {
        setFieldErrors({ password: "Use a shorter password (max 128 characters)." })
      } else if (code === "VALIDATION_ERROR") {
        setFormError(error.message || "Check the highlighted fields and try again.")
      } else {
        setFormError(
          error.message || "We couldn't create your account. Please try again."
        )
      }

      setSubmitting(false)
      return
    }

    setSubmitting(false)
    setCreated(true)
  }

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }}
        className="mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-8 lg:py-14"
      >
        <div className="grid overflow-hidden rounded-[10px] border border-steel bg-timetable shadow-[0_30px_70px_-46px_rgba(17,28,40,0.6)] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <section className="relative overflow-hidden bg-rail px-6 py-9 text-white sm:px-9 sm:py-11 lg:px-10 lg:py-12">
            <div aria-hidden="true" className="rail-grid absolute inset-0" />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[3px] bg-signal"
            />

            <motion.div
              variants={container}
              initial="hidden"
              animate="show"
              className="relative flex h-full flex-col"
            >
              <motion.p
                variants={item}
                className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.16em] text-white/60 uppercase"
              >
                <span aria-hidden="true" className="size-1.5 bg-signal" />
                Passenger registration · 01
              </motion.p>

              <motion.h1
                variants={item}
                className="mt-5 max-w-[18ch] text-[30px] leading-[1.08] font-semibold tracking-[-0.03em] text-balance sm:text-[38px]"
              >
                Create your RailExpress account.
              </motion.h1>

              <motion.p
                variants={item}
                className="mt-4 max-w-[42ch] text-[14px] leading-relaxed text-white/70 sm:text-[15px]"
              >
                One account for schedules, seat availability, and every booking
                you make across Bangladesh.
              </motion.p>

              <motion.div variants={item} className="mt-8">
                <div className="flex items-center justify-between font-mono text-[9px] tracking-[0.14em] text-white/50 uppercase">
                  <span>Guest</span>
                  <span>Passenger</span>
                </div>
                <div className="relative mt-3 h-px bg-white/20">
                  <motion.span
                    aria-hidden="true"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.9, delay: 0.35, ease }}
                    className="absolute inset-0 origin-left bg-signal"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute top-1/2 left-0 size-2 -translate-y-1/2 rounded-full bg-white ring-4 ring-rail"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute top-1/2 right-0 size-2 -translate-y-1/2 rounded-full bg-signal ring-4 ring-rail"
                  />
                </div>
              </motion.div>

              <motion.ul
                variants={item}
                className="mt-8 space-y-5 border-t border-white/10 pt-7"
              >
                <li className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-3">
                  <span className="font-mono text-[10px] text-signal">01</span>
                  <span>
                    <span className="block text-[13px] font-semibold">
                      Passenger by default
                    </span>
                    <span className="mt-1 block text-[13px] leading-relaxed text-white/60">
                      Public signup always creates a passenger account. Operator
                      and admin access is provisioned internally.
                    </span>
                  </span>
                </li>
                <li className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-3">
                  <span className="font-mono text-[10px] text-signal">02</span>
                  <span>
                    <span className="block text-[13px] font-semibold">
                      No verification email
                    </span>
                    <span className="mt-1 block text-[13px] leading-relaxed text-white/60">
                      You are signed in immediately after creating the account.
                    </span>
                  </span>
                </li>
                <li className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-3">
                  <span className="font-mono text-[10px] text-signal">03</span>
                  <span>
                    <span className="block text-[13px] font-semibold">
                      One account, every journey
                    </span>
                    <span className="mt-1 block text-[13px] leading-relaxed text-white/60">
                      Your profile and booking history stay in one place.
                    </span>
                  </span>
                </li>
              </motion.ul>

              <p className="mt-auto pt-10 font-mono text-[9px] leading-relaxed tracking-[0.1em] text-white/40 uppercase">
                Educational project · Not affiliated with Bangladesh Railway
              </p>
            </motion.div>
          </section>

          <section className="px-6 py-9 sm:px-9 sm:py-11 lg:px-10 lg:py-12">
            <div className="mx-auto w-full max-w-[440px]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] font-medium tracking-[0.14em] text-signal uppercase">
                    New account
                  </p>
                  <h2 className="mt-2 text-[24px] leading-tight font-semibold tracking-[-0.025em] text-graphite">
                    Register
                  </h2>
                </div>
                <p className="pt-1 text-[13px] text-graphite/60">
                  Already registered?{" "}
                  <Link
                    href={loginHref}
                    className={cn(
                      "rounded-[2px] font-semibold text-rail underline-offset-4 transition-colors hover:text-signal hover:underline",
                      focusRing
                    )}
                  >
                    Sign in
                  </Link>
                </p>
              </div>

              {returningToPage ? (
                <p className="mt-5 flex items-start gap-2 rounded-[6px] border border-signal/20 bg-signal-soft px-3 py-2.5 text-[12px] leading-relaxed text-graphite/75">
                  <ArrowRight
                    aria-hidden="true"
                    className="mt-0.5 size-3.5 shrink-0 text-signal"
                    strokeWidth={2}
                  />
                  <span>
                    Create an account to continue to{" "}
                    <span className="font-mono text-[11px] font-medium text-graphite">
                      {next}
                    </span>
                    .
                  </span>
                </p>
              ) : null}

              <div className="mt-6 flex gap-3 rounded-[6px] border border-signal/20 bg-signal-soft px-3.5 py-3">
                <ShieldCheck
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-signal"
                  strokeWidth={1.9}
                />
                <p className="text-[12px] leading-relaxed text-graphite/75">
                  This creates a <strong className="font-semibold text-graphite">Passenger</strong>{" "}
                  account. No verification email is required — you will be signed
                  in immediately.
                </p>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                {created ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.3, ease }}
                    className="mt-8 rounded-[6px] border border-signal/25 bg-signal-soft p-5"
                    role="status"
                    aria-live="polite"
                  >
                    <span className="flex size-9 items-center justify-center rounded-full bg-signal text-white">
                      <Check className="size-4" strokeWidth={2.4} aria-hidden="true" />
                    </span>
                    <h3 className="mt-3 text-[16px] font-semibold text-graphite">
                      Passenger account created
                    </h3>
                    <p className="mt-1 text-[13px] leading-relaxed text-graphite/70">
                      You are signed in as{" "}
                      <span className="font-medium text-graphite">
                        {email.trim()}
                      </span>
                      .{" "}
                      {returningToPage
                        ? "Taking you to your booking…"
                        : "Taking you to the home page…"}
                    </p>
                    <Link
                      href={next}
                      className={cn(
                        "mt-4 inline-flex h-10 items-center gap-2 rounded-[4px] bg-rail px-4 text-[13px] font-semibold text-white transition-colors hover:bg-rail-deep",
                        focusRing
                      )}
                    >
                      {returningToPage ? "Continue to booking" : "Go to home"}
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    noValidate
                    onSubmit={onSubmit}
                    className="mt-7 space-y-5"
                  >
                    <div>
                      <label htmlFor="name" className={labelClass}>
                        Full name
                      </label>
                      <input
                        id="name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        required
                        minLength={2}
                        maxLength={100}
                        value={name}
                        onChange={(event) => {
                          setName(event.target.value)
                          if (fieldErrors.name) {
                            setFieldErrors((current) => ({
                              ...current,
                              name: undefined,
                            }))
                          }
                        }}
                        aria-invalid={Boolean(fieldErrors.name)}
                        aria-describedby={
                          fieldErrors.name ? "name-error" : undefined
                        }
                        placeholder="e.g. Ayesha Rahman"
                        className={cn(inputClass, "mt-2")}
                      />
                      <FieldError id="name-error" message={fieldErrors.name} />
                    </div>

                    <div>
                      <label htmlFor="email" className={labelClass}>
                        Email address
                      </label>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value)
                          if (fieldErrors.email) {
                            setFieldErrors((current) => ({
                              ...current,
                              email: undefined,
                            }))
                          }
                          setDuplicateEmail(false)
                        }}
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby={
                          fieldErrors.email ? "email-error" : undefined
                        }
                        placeholder="you@example.com"
                        className={cn(inputClass, "mt-2")}
                      />
                      <FieldError id="email-error" message={fieldErrors.email} />
                      {duplicateEmail ? (
                        <p className="mt-1.5 text-[12px] text-graphite/60">
                          Try signing in instead:{" "}
                          <Link
                            href={loginHref}
                            className={cn(
                              "rounded-[2px] font-semibold text-rail underline underline-offset-2 transition-colors hover:text-signal",
                              focusRing
                            )}
                          >
                            go to sign in
                          </Link>
                          .
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <div className="flex items-baseline justify-between gap-3">
                        <label htmlFor="password" className={labelClass}>
                          Password
                        </label>
                        <span className="font-mono text-[9px] tracking-[0.08em] text-graphite/45 uppercase">
                          Min 8 characters
                        </span>
                      </div>
                      <div className="relative mt-2">
                        <input
                          id="password"
                          name="password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="new-password"
                          required
                          minLength={8}
                          maxLength={128}
                          value={password}
                          onChange={(event) => {
                            setPassword(event.target.value)
                            if (fieldErrors.password) {
                              setFieldErrors((current) => ({
                                ...current,
                                password: undefined,
                              }))
                            }
                          }}
                          aria-invalid={Boolean(fieldErrors.password)}
                          aria-describedby={
                            fieldErrors.password ? "password-error" : undefined
                          }
                          placeholder="Create a password"
                          className={cn(inputClass, "pr-11")}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((value) => !value)}
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          aria-pressed={showPassword}
                          className={cn(
                            "absolute top-1/2 right-1 flex size-10 -translate-y-1/2 items-center justify-center rounded-[4px] text-graphite/45 transition-colors hover:bg-concourse hover:text-rail",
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
                      <FieldError
                        id="password-error"
                        message={fieldErrors.password}
                      />
                    </div>

                    <AnimatePresence initial={false}>
                      {formError ? (
                        <motion.p
                          key="form-error"
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="flex items-start gap-2 overflow-hidden rounded-[4px] border border-destructive/20 bg-destructive/5 px-3 py-2 text-[12px] leading-relaxed text-destructive"
                          role="alert"
                        >
                          <AlertCircle
                            aria-hidden="true"
                            className="mt-0.5 size-3.5 shrink-0"
                          />
                          {formError}
                        </motion.p>
                      ) : null}
                    </AnimatePresence>

                    <button
                      type="submit"
                      disabled={submitting}
                      className={cn(
                        "group/cta flex h-12 w-full items-center justify-center gap-2 rounded-[4px] bg-signal px-4 text-[13px] font-semibold text-white transition-colors hover:bg-signal-deep disabled:cursor-not-allowed disabled:opacity-70 sm:gap-2.5 sm:px-5 sm:text-[14px]",
                        focusRing
                      )}
                    >
                      {submitting ? (
                        <>
                          <Loader2
                            aria-hidden="true"
                            className="size-4 animate-spin"
                          />
                          Creating account…
                        </>
                      ) : (
                        <>
                          Create passenger account
                          <ArrowRight
                            aria-hidden="true"
                            className="size-4 transition-transform duration-300 group-hover/cta:translate-x-0.5"
                          />
                        </>
                      )}
                    </button>

                    <p className="text-center text-[11px] leading-relaxed text-graphite/45">
                      By registering you create a demo account for this
                      educational project. No phone number and no role selector
                      are required.
                    </p>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </section>
        </div>
      </motion.div>
    </MotionConfig>
  )
}

function FieldError({
  id,
  message,
}: {
  id: string
  message: string | undefined
}) {
  if (!message) {
    return null
  }

  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 flex items-center gap-1.5 text-[12px] text-destructive"
    >
      <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
      {message}
    </p>
  )
}
