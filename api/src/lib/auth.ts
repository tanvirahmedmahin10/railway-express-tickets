import { APIError, createAuthMiddleware } from "better-auth/api";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins";

import { client, db } from "../config/db.ts";

const clientUrl = process.env.CLIENT_URL ?? "http://localhost:3000";

const trustedOrigins = new Set([clientUrl]);

if (process.env.NODE_ENV !== "production") {
  trustedOrigins.add("http://localhost:3000");
  trustedOrigins.add("http://127.0.0.1:3000");
}

/**
 * Better Auth owns the `user`, `session`, `account`, and `verification`
 * collections in the shared RailExpress database.
 *
 * The public signup route is locked to the `passenger` role in two layers:
 * 1. The admin plugin sets `defaultRole: "passenger"`.
 * 2. The signup hook strips `role` and the other admin-managed fields before
 *    Better Auth parses the payload, so a tampered request still creates a
 *    passenger instead of failing or escalating.
 */
export const auth = betterAuth({
  appName: "RailExpress",
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:4000",
  secret: process.env.BETTER_AUTH_SECRET,
  database: mongodbAdapter(db, { client }),
  trustedOrigins: [...trustedOrigins],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
    requireEmailVerification: false,
  },
  plugins: [
    admin({
      defaultRole: "passenger",
      adminRoles: ["admin"],
    }),
  ],
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-up/email") {
        return;
      }

      const body = ctx.body as Record<string, unknown> | undefined;

      if (body) {
        // Public signup can never set privileged or admin-managed fields.
        delete body.role;
        delete body.banned;
        delete body.banReason;
        delete body.banExpires;
      }

      const name = typeof body?.name === "string" ? body.name.trim() : "";

      if (name.length < 2 || name.length > 100) {
        throw APIError.from("BAD_REQUEST", {
          code: "VALIDATION_ERROR",
          message: "Full name must be between 2 and 100 characters.",
        });
      }

      if (body) {
        body.name = name;
      }
    }),
  },
});
