import {createFileRoute} from "@tanstack/react-router";
import Views from "../analytics/Views.jsx";
export const Route=createFileRoute("/views")({
 ssr:false,
 head:()=>({meta:[{title:"TITAN STEEL VIEWS"},{name:"robots",content:"noindex,nofollow"}]}),
 component:Views
});
