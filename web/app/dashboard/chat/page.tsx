import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { ChatView } from "@/components/chat/chat-view"
import { getSessionUser } from "@/lib/server-session"

export const metadata: Metadata = {
  title: "Chat — RailExpress",
  description:
    "Ask the RailExpress assistant about trains, routes, fares, and your bookings.",
}

export default async function ChatPage() {
  const user = await getSessionUser()

  if (!user) {
    redirect("/login?next=/dashboard/chat")
  }

  return (
    <main className="min-h-[calc(100svh-72px)] bg-concourse">
      <ChatView userName={user.name} />
    </main>
  )
}
