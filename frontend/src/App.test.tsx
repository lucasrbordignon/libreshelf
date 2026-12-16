// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { App } from "./App";

vi.mock("@wailsio/runtime", () => ({
  Call: { ByName: vi.fn().mockResolvedValue("libreshelf") },
}));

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
