import { createFileRoute } from "@tanstack/react-router";
import TitanApp from "@/components/titan/TitanApp";
import titanCss from "@/components/titan/titan.css?url";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TITAN STEEL Dice App" },
      { name: "description", content: "Official dice and energy companion for TITAN STEEL, Print Build Play." },
      { name: "theme-color", content: "#050b14" },
    ],
    links: [{ rel: "stylesheet", href: titanCss }],
  }),
  component: TitanAppRoute,
});

// Atom answers from the local V1.24 rulebook only (ATOM-03): no live AI, no speech service.
function TitanAppRoute() {
  return <TitanApp />;
}