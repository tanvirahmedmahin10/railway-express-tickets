import type { Metadata } from "next"

import { UserRoleManager } from "@/components/admin/user-role-manager"

export const metadata: Metadata = {
  title: "Users & roles — RailExpress Admin",
  description:
    "Manage RailExpress account roles: passenger, operator, or admin.",
}

export default function AdminUsersPage() {
  return <UserRoleManager />
}
