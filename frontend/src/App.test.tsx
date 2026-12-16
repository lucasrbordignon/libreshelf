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
          { id: "m0", title: "Libreshelf M0 fixture", authors: "" },
        ]);
      }
      return Promise.resolve("libreshelf");
    }),
  },
}));

vi.mock("./reader/FormattedReader", () => ({ FormattedReader: () => null }));

test("exposes the desktop connection and theme controls", async () => {
  render(<App />);
  expect(screen.getByRole("heading", { name: "libreshelf" })).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Theme"), {
    target: { value: "dark" },
  });
  expect(screen.getByRole("main").getAttribute("data-theme")).toBe("dark");
  fireEvent.click(
    screen.getByRole("button", { name: "Check desktop connection" }),
  );
  expect(await screen.findByText("Desktop connection available")).toBeTruthy();
});

test("shows the books returned by the desktop importer", async () => {
  render(<App />);
  expect(await screen.findByText("Your library is empty.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Import EPUB" }));
  fireEvent.click(
    await screen.findByRole("button", { name: "Libreshelf M0 fixture" }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Text preview" }));
  expect(await screen.findByText("Read between the lines.")).toBeTruthy();
  expect(screen.getByText("Text preview · Chapter 2 of 2")).toBeTruthy();
});
