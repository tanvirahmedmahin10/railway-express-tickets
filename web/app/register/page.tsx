import type { Metadata } from "next"

import { RegisterForm } from "@/components/register-form"

export const metadata: Metadata = {
  title: "Create a passenger account — RailExpress",
  description:
    "Register a RailExpress passenger account with your name, email, and password. No verification email is required.",
}

export default function RegisterPage() {
  return (
    <main className="min-h-[calc(100svh-72px)] bg-concourse">
      <RegisterForm />
    </main>
  )
}
