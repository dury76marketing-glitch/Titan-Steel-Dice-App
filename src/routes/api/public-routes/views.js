import { createFileRoute } from "@tanstack/react-router";
import { secrets } from "base44:runtime";
import { handleViews, entityStore } from "../../../analytics/server.js";
// Optional overrides: when absent, the server generates and keeps its own signing
// key and starts from the default PIN, so the dashboard needs no setup.
const read=async name=>{try{return await secrets.get(name);}catch{return undefined;}};
export const Route=createFileRoute("/api/public-routes/views")({
 server:{handlers:{POST:async({request,context})=>handleViews(request,{
  secret:await read("VIEWS_SECRET"),
  initialPin:await read("VIEWS_INITIAL_PIN")||"1976",
  scope:new URL(request.url).host,
  store:()=>entityStore(context.getBase44().asServiceRole.entities)
 })}}
});