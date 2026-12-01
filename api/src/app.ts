import express from "express";

/**
 * Express application shell (no business features implemented yet).
 *
 * Critical middleware order per docs/06-api-design.md §2.1:
 * 1. Mount Better Auth handler at `/api/auth/*splat` BEFORE `express.json()`.
 * 2. Mount `express.json()` and `express.urlencoded({ extended: true })` (for SSLCommerz POST callbacks).
 * 3. Mount feature module routers under `/api/*`.
 * 4. Mount canonical error-handling middleware last.
 */
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

export default app;
