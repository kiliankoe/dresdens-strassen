import { useState } from "react";

const COOKIE_NAME = "lineage-dialog-seen";

function hasSeenDialog(): boolean {
  if (typeof document === "undefined") return true;
  return document.cookie
    .split("; ")
    .some((entry) => entry === `${COOKIE_NAME}=1`);
}

export function LineageDialog() {
  const [isOpen, setIsOpen] = useState(() => !hasSeenDialog());

  const dismiss = () => {
    document.cookie = `${COOKIE_NAME}=1; max-age=31536000; path=/; SameSite=Lax`;
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={dismiss}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button
          className="modal-close"
          onClick={dismiss}
          aria-label="Schließen"
        >
          ×
        </button>

        <h1>Danksagung</h1>

        <p>
          Danke an <a href="https://chaos.social/@kilian">kilian</a> für die
          Inspiration.
        </p>
        <p>
          <a
            href="https://strassen.dresden.lol"
            target="_blank"
            rel="noopener noreferrer"
          >
            → Zum Originalprojekt „Dresdens Straßen“
          </a>
        </p>

        <button className="dialog-dismiss" onClick={dismiss}>
          Schließen
        </button>
      </div>
    </div>
  );
}
