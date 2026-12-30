// POST /api/atom — bounded, same-origin Atom endpoint, text only.
// ATOM-03: no provider, no admission and no cache are wired here, so every request
// resolves from the local V1.24 rulebook (kind: verified/reference/unknown). Zero AI spend.
import { createFileRoute } from "@tanstack/react-router";
import { handleAtomRequest } from "@/atom/endpoint.js";

export const Route = createFileRoute("/api/atom")({
  server: {
    handlers: {
      POST: ({ request }) => handleAtomRequest(request, {}),
    },
  },
});