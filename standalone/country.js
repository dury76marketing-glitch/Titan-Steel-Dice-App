import {isIP} from "node:net";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
import maxmind from "maxmind";
const require=createRequire(import.meta.url);
const region=new Intl.DisplayNames(["en"],{type:"region",fallback:"none"});
export function normalizeCountry(value){return typeof value==="string"&&/^[A-Z]{2}$/.test(value)&&value!=="ZZ"&&region.of(value)?value:"ZZ";}
export async function makeCountryLookup(path=process.env.VIEWS_COUNTRY_MMDB){
 const file=path||join(dirname(require.resolve("@ip-location-db/dbip-country-mmdb/package.json")),"dbip-country.mmdb");
 const reader=await maxmind.open(file);
 return ip=>{try{return isIP(ip)?normalizeCountry((()=>{const row=reader.get(ip);return row?.country_code||row?.country?.iso_code;})()):"ZZ";}catch{return "ZZ";}};
}
export function identifySource(req,{trustRailway=false}={}){
 // Railway public edge overwrites X-Real-IP. The explicit trust flag assumes
 // all private-network workloads are trusted; no TCP proxy/direct public port.
 const header=req.headers["x-real-ip"];
 if(trustRailway&&typeof header==="string"&&isIP(header))return {ip:header,trusted:true};
 const ip=req.socket.remoteAddress||"";
 return {ip,trusted:false};
}
