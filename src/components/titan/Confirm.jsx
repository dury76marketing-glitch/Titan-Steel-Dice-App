import { useState } from "react";
import Modal from "./Modal.jsx";

/** Confirmation with an optional "I checked the board" tick box before committing. */
export default function Confirm({ title, text, check, action = "Confirm", disabled, onConfirm, onClose, children }) {
  const [ok, setOk] = useState(false);
  return (
    <Modal title={title} onClose={onClose}>
      {text && <p>{text}</p>}
      {children}
      {check && (
        <label className="ts-check">
          <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
          <span>{check}</span>
        </label>
      )}
      <div className="ts-row ts-end">
        <button className="ts-btn is-quiet" onClick={onClose}>Cancel</button>
        <button
          className="ts-btn is-primary"
          disabled={disabled || (Boolean(check) && !ok)}
          onClick={() => { onConfirm(); onClose(); }}
        >
          {action}
        </button>
      </div>
    </Modal>
  );
}