import { useEffect, useRef } from "react";

export default function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} className="ts-modal" onClose={onClose} aria-label={title}>
      <h2 className="ts-title">{title}</h2>
      {children}
    </dialog>
  );
}