import { Call } from "@wailsio/runtime";
import { useState } from "react";

export function App() {
  const [theme, setTheme] = useState("light");
  const [status, setStatus] = useState<string>();
  async function verifyConnection() {
    try {
      const name = await Call.ByName("main.DesktopService.ProductName");
      setStatus(
        name === "libreshelf"
          ? "Desktop connection available"
          : "Unexpected desktop response",
      );
    } catch {
      setStatus("Desktop connection unavailable");
    }
  }

  return (
    <main
      data-theme={theme}
      className="grid min-h-screen grid-cols-[240px_1fr]"
    >
      <aside className="flex flex-col border-r p-5">
        <h1 className="text-xl font-bold">libreshelf</h1>
        <p className="mt-auto">Offline • Local Only</p>
      </aside>
      <section className="p-8" aria-label="Desktop setup">
        <label htmlFor="theme">Theme </label>
        <select
          id="theme"
          value={theme}
          onChange={(event) => setTheme(event.target.value)}
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
          <option value="sepia">Sepia</option>
        </select>
        <p className="mt-4">
          <button onClick={verifyConnection}>Check desktop connection</button>
        </p>
        <p role="status">{status}</p>
      </section>
    </main>
  );
}
