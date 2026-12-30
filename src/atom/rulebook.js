// Single active rulebook registry. Customer Edition V1.24 is the only authority.
// Source: Titan_Steel_Rulebook_v1.24_Customer_Edition.pdf (43 pages).
import SOURCE from "./rulebook_v1.24.js";
import AMENDMENTS from "./rule_amendments_v1.24.js";

export const RULEBOOK_VERSION = "1.24";
export const APP_VERSION = "1.7.2";
export const RULEBOOK_SHA256 =
  "172aab406108c596e24ea5a6fb79af9d128be0c8ff2bfb8365beec5e01f3f1cd";

// One indexed record per PDF page: v1.24-p01 … v1.24-p43.
export const RULEBOOK = {
  version: RULEBOOK_VERSION,
  appVersion: APP_VERSION,
  source: SOURCE.source,
  language: SOURCE.language,
  sha256: RULEBOOK_SHA256,
  pages: SOURCE.pages.map((p) => ({
    page: p.page,
    page_id: p.page_id,
    title: p.title,
    text: p.text,
    native_text: p.native_text,
    visual_reference: p.visual_reference,
  })),
};

export const PAGE_COUNT = RULEBOOK.pages.length;

// Structured, page-cited aid. The official V1.24 pages win on any conflict.
export const RULE_AMENDMENTS = AMENDMENTS.rules.map((r) => ({
  id: r.id,
  pages: r.source_pages,
  summary: r.normative_summary,
}));

// Cross-reference pages Atom should also read for the combat/victory clusters.
export const CROSS_REFERENCE_PAGES = [10, 17, 18, 19, 20, 24, 25, 26, 27, 28, 34, 35, 36, 37, 38, 39, 43];

export const pageById = (id) => RULEBOOK.pages.find((p) => p.page_id === id);