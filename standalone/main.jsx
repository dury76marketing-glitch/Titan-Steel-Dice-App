import { createRoot } from "react-dom/client";
import { lazy,Suspense } from "react";
import TitanApp from "../src/components/titan/TitanApp.jsx";
import "../src/components/titan/titan.css";
const Views=lazy(()=>import("../src/analytics/Views.jsx"));
const isViews=location.pathname==="/views"||location.pathname==="/views/";
if(isViews){document.title="TITAN STEEL VIEWS";const robots=document.createElement("meta");robots.name="robots";robots.content="noindex,nofollow";document.head.append(robots);}
createRoot(document.getElementById("root")).render(isViews?<Suspense fallback={<p>Loading…</p>}><Views/></Suspense>:<TitanApp/>);
