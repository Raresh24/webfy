import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { markDemoSession, wasDemoSession } from "../src/lib/demo";
import { useOnUnauthorized } from "../src/lib/useUnauthorized";

let where: { pathname: string; state: unknown } | null = null;
function Spy() {
  const l = useLocation();
  where = { pathname: l.pathname, state: l.state };
  return null;
}
const wrapper = ({ children }: { children: ReactNode }) => (
  <MemoryRouter initialEntries={["/start"]}>
    <Routes>
      <Route path="*" element={<Spy />} />
    </Routes>
    {children}
  </MemoryRouter>
);

afterEach(() => {
  localStorage.clear();
  where = null;
});

describe("useOnUnauthorized", () => {
  it("sends an ended demo to /try with a note and forgets the marker", () => {
    markDemoSession();
    const { result } = renderHook(() => useOnUnauthorized(), { wrapper });
    act(() => result.current({ midSession: true }));
    expect(where).toEqual({ pathname: "/try", state: { message: "Your demo has ended." } });
    expect(wasDemoSession()).toBe(false);
  });

  it("sends everyone else to /login, with a note only mid-session", () => {
    const { result } = renderHook(() => useOnUnauthorized(), { wrapper });
    act(() => result.current({ midSession: true }));
    expect(where).toEqual({ pathname: "/login", state: { message: "Your session ended. Please sign in again." } });
    act(() => result.current());
    expect(where).toEqual({ pathname: "/login", state: null });
  });
});
