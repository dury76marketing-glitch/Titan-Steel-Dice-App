// LANG-02 phase 2: localized rulebook page bodies, one module per locale.
// The English V1.24 corpus in src/atom/rulebook_v1.24.js stays the single authority and the
// source Atom cites. A locale module supplies a title and body per page number and nothing
// else: page order, page ids and the English source are never translated or reordered.
// Waves are added one locale at a time; a missing page falls back to the English body.
import it from "./it.js";

export default { it };