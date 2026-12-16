// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { App } from "./App";

afterEach(cleanup);

vi.mock("@wailsio/runtime", () => ({
  Call: {
    ByName: vi.fn((method: string) => {
      if (method.endsWith(".Books")) return Promise.resolve([]);
      if (method.endsWith(".ReadChapter")) {
        return Promise.resolve({
          index: 1,
          count: 2,
          paragraphs: ["Read between the lines."],
        });
      }
      if (method.endsWith(".ImportEPUB")) {
        return Promise.resolve([
          {
            id: "m0",
            title: "Libreshelf M0 fixture",
            authors: "Mara Vale",
            size: 1536,
            progress: 35,
            started: true,
            lastReadAt: 1,
          },
        ]);
      }
      return Promise.resolve("libreshelf");
    }),
  },
}));

vi.mock("./reader/FormattedReader", () => ({
  FormattedReader: ({ onText }: { onText: () => void }) => (
    <button onClick={onText}>Text preview</button>
  ),
}));

test("exposes the library layout and theme controls", async () => {
  render(<App />);
  expect(screen.getByRole("heading", { name: "Your library" })).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Theme"), {
    target: { value: "dark" },
  });
  expect(
    screen
      .getByRole("main")
      .closest("[data-theme]")
      ?.getAttribute("data-theme"),
  ).toBe("dark");
  expect(await screen.findByText("Your library is empty.")).toBeTruthy();
});

test("shows the books returned by the desktop importer", async () => {
  render(<App />);
  expect(await screen.findByText("Your library is empty.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Import" }));
  expect(await screen.findByRole("button", { name: "Resume" })).toBeTruthy();
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "unrelated" },
  });
  expect(screen.getByText("No books match this search.")).toBeTruthy();
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "mara" },
  });
  fireEvent.click(
    await screen.findByRole("button", { name: "Libreshelf M0 fixture" }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Text preview" }));
  expect(await screen.findByText("Read between the lines.")).toBeTruthy();
  expect(screen.getByText("Text preview · Chapter 2 of 2")).toBeTruthy();
});
