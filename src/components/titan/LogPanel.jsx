export default function LogPanel({ log }) {
  return (
    <details className="ts-panel">
      <summary>Recent results ({log.length})</summary>
      {log.length === 0 && <p className="ts-note">Nothing recorded yet.</p>}
      <ol className="ts-log">
        {log.map((e) => <li key={e.n}><strong>P{e.who}</strong> {e.text}</li>)}
      </ol>
    </details>
  );
}