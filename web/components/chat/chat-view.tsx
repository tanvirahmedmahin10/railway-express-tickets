"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import ReactMarkdown, { type Components } from "react-markdown"
import remarkGfm from "remark-gfm"
import {
  ArrowLeft,
  Bot,
  Loader2,
  SendHorizontal,
  Sparkles,
  UserRound,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type ChatRole = "user" | "assistant"

type ChatMessage = {
  id: number
  role: ChatRole
  content: string
}

type ChatResponse = {
  data?: { reply?: string }
  error?: { message?: string }
}

const SUGGESTIONS = [
  "What is my latest booking?",
  "What is my last transaction ID?",
  "Which trains run from Dhaka to Chattogram?",
]

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-timetable"

// Gemini replies arrive as Markdown. Map the common elements onto the
// RailExpress type scale and keep long code/tables scrollable inside a bubble.
const markdownComponents: Components = {
  p: ({ children }) => <p className="mt-2 first:mt-0">{children}</p>,
  h1: ({ children }) => (
    <h1 className="mt-4 mb-1.5 text-[16px] font-semibold text-graphite first:mt-0">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="mt-4 mb-1.5 text-[15px] font-semibold text-graphite first:mt-0">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mt-4 mb-1.5 text-[14px] font-semibold text-graphite first:mt-0">
      {children}
    </h3>
  ),
  h4: ({ children }) => (
    <h4 className="mt-3 mb-1 text-[13px] font-semibold text-graphite first:mt-0">
      {children}
    </h4>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-graphite">{children}</strong>
  ),
  em: ({ children }) => <em className="italic">{children}</em>,
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-signal underline underline-offset-2 hover:text-signal-deep"
    >
      {children}
    </a>
  ),
  ul: ({ children }) => (
    <ul className="mt-2 list-disc space-y-1 pl-4 marker:text-signal">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="mt-2 list-decimal space-y-1 pl-4 marker:font-semibold marker:text-signal">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-0.5">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="mt-3 border-l-2 border-signal/40 pl-3 text-graphite/65 italic">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-4 border-steel-soft" />,
  pre: ({ children }) => (
    <pre className="mt-3 overflow-x-auto rounded-[4px] bg-graphite p-3 text-[12px] text-white [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-white">
      {children}
    </pre>
  ),
  code: ({ children }) => (
    <code className="rounded bg-steel-soft px-1 py-0.5 font-mono text-[11.5px] text-rail">
      {children}
    </code>
  ),
  table: ({ children }) => (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full border-collapse text-left text-[12px]">
        {children}
      </table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-steel px-2 py-1 font-semibold text-graphite">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-b border-steel-soft px-2 py-1">{children}</td>
  ),
}

export function ChatView({ userName }: { userName: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 0,
      role: "assistant",
      content: `Hi ${userName.split(/\s+/)[0] || "there"}! Ask me about trains, routes, fares, your bookings, or payment transactions.`,
    },
  ])
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)
  const nextId = useRef(1)
  const inputRef = useRef<HTMLInputElement>(null)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" })
  }, [messages])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const content = input.trim()

    if (!content || sending) {
      return
    }

    setMessages((current) => [
      ...current,
      { id: nextId.current++, role: "user", content },
    ])
    setInput("")
    setSending(true)

    try {
      const response = await fetch("/api/v1/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: content }),
      })
      const body = (await response
        .json()
        .catch(() => null)) as ChatResponse | null
      const reply = body?.data?.reply?.trim()

      if (!response.ok || !reply) {
        throw new Error(
          body?.error?.message ??
            "The assistant could not answer that. Please try again."
        )
      }

      setMessages((current) => [
        ...current,
        { id: nextId.current++, role: "assistant", content: reply },
      ])
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          id: nextId.current++,
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : "The assistant could not answer that. Please try again.",
        },
      ])
    } finally {
      setSending(false)
      inputRef.current?.focus()
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[920px] flex-col px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.14em] text-signal uppercase">
            <span aria-hidden="true" className="size-1.5 bg-signal" />
            Dashboard / Assistant
          </p>
          <h1 className="mt-2 text-[26px] leading-tight font-semibold tracking-[-0.025em] text-graphite sm:text-[30px]">
            Chat with RailExpress
          </h1>
        </div>
        <Link
          href="/dashboard"
          className={cn(
            "inline-flex h-9 items-center gap-2 rounded-[4px] border border-steel px-3 text-[12px] font-medium text-graphite/70 transition-colors hover:border-rail hover:text-rail",
            focusRing
          )}
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" strokeWidth={1.9} />
          Dashboard
        </Link>
      </div>

      <section className="flex min-h-[520px] flex-col overflow-hidden rounded-[10px] border border-steel bg-timetable shadow-[0_20px_50px_-46px_rgba(17,28,40,0.5)]">
        <header className="flex items-center justify-between gap-3 border-b border-steel-soft px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-full bg-rail text-white">
              <Bot aria-hidden="true" className="size-4" strokeWidth={1.8} />
            </span>
            <div>
              <p className="text-[13px] leading-tight font-semibold text-graphite">
                RailExpress assistant
              </p>
              <p className="text-[11px] text-graphite/50">
                Answers about trains, routes, fares, and bookings
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-[3px] border border-signal/25 bg-signal-soft px-2 py-1 font-mono text-[9px] font-medium tracking-[0.12em] text-signal uppercase">
            <Sparkles aria-hidden="true" className="size-3" strokeWidth={1.9} />
            Beta
          </span>
        </header>

        <div
          className="h-[400px] flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:h-[460px] sm:px-5"
          aria-live="polite"
          aria-label="Conversation"
          aria-busy={sending}
        >
          {messages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))}

          {messages.length === 1 ? (
            <div className="pt-2">
              <p className="font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/40 uppercase">
                Try asking
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => {
                      setInput(suggestion)
                      inputRef.current?.focus()
                    }}
                    className={cn(
                      "rounded-[4px] border border-steel bg-concourse px-3 py-2 text-left text-[12px] text-graphite/70 transition-colors hover:border-rail hover:text-rail",
                      focusRing
                    )}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {sending ? (
            <p className="flex items-center gap-2 text-[12px] text-graphite/50">
              <Loader2
                aria-hidden="true"
                className="size-3.5 animate-spin"
                strokeWidth={1.9}
              />
              Thinking…
            </p>
          ) : null}

          <div ref={endRef} />
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-steel-soft bg-concourse/60 px-4 py-3 sm:px-5"
        >
          <label htmlFor="chat-message" className="sr-only">
            Message
          </label>
          <Input
            id="chat-message"
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask about trains, routes, fares, or bookings…"
            autoComplete="off"
            maxLength={1000}
            className="h-10 bg-timetable text-[13px]"
          />
          <Button
            type="submit"
            variant="rail"
            disabled={!input.trim() || sending}
            className="h-10 w-[92px] shrink-0 gap-1.5 rounded-[4px] px-3.5 text-[13px] font-semibold"
          >
            {sending ? (
              <>
                Sending
                <Loader2
                  aria-hidden="true"
                  className="size-3.5 animate-spin"
                  strokeWidth={1.9}
                />
              </>
            ) : (
              <>
                Send
                <SendHorizontal
                  aria-hidden="true"
                  className="size-3.5"
                  strokeWidth={1.9}
                />
              </>
            )}
          </Button>
        </form>
      </section>
    </div>
  )
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user"

  return (
    <div className={cn("flex gap-2.5", isUser && "flex-row-reverse")}>
      <span
        className={cn(
          "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full",
          isUser ? "bg-concourse text-rail" : "bg-rail text-white"
        )}
        aria-hidden="true"
      >
        {isUser ? (
          <UserRound className="size-3.5" strokeWidth={1.9} />
        ) : (
          <Bot className="size-3.5" strokeWidth={1.9} />
        )}
      </span>
      <div className={cn("max-w-[80%]", isUser && "text-right")}>
        <p
          className={cn(
            "font-mono text-[9px] font-medium tracking-[0.1em] uppercase",
            isUser ? "text-graphite/40" : "text-signal"
          )}
        >
          {isUser ? "You" : "Assistant"}
        </p>
        {isUser ? (
          <p className="mt-1 inline-block rounded-[6px] bg-rail px-3 py-2 text-left text-[13px] leading-relaxed whitespace-pre-wrap text-white">
            {message.content}
          </p>
        ) : (
          <div className="mt-1 inline-block rounded-[6px] border border-steel-soft bg-concourse px-3 py-2 text-left text-[13px] leading-relaxed text-graphite/80">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={markdownComponents}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  )
}
