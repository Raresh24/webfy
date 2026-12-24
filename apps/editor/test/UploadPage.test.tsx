import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { strToU8, zipSync } from "fflate";
import UploadPage from "../src/pages/UploadPage";
import Login from "../src/pages/Login";

const API = "http://localhost:8787";
const site = (kind: "upload" | "builder") => ({
  id: "s1",
  slug: "atlas",
  name: "Forme Atlas",
  updatedAt: 1,
  url: "https://atlas.webfy.page",
  publishedAt: null,
  messageCount: 0,
  kind,
  document: {},
});
const deploy = { id: "u1", createdAt: 2, fileCount: 2, bytes: 30, active: true };

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

type Handler = (url: string, init: RequestInit) => Response | Promise<Response>;

function mockFetch(overrides: Record<string, Handler> = {}, kind: "upload" | "builder" = "upload") {
  const fn = vi.fn(async (input: string, init: RequestInit = {}) => {
    const url = String(input);
    const method = init.method ?? "GET";
    const key = `${method} ${url.replace(API, "").replace(/\?.*$/, "")}`;
    if (overrides[key]) return overrides[key]!(url, init);
    if (key === "GET /sites/s1") return json(200, { site: site(kind) });
    if (key === "POST /sites/s1/uploads") return json(201, { upload: { id: "u1" } });
    if (key === "PUT /sites/s1/uploads/u1/file") return new Response(null, { status: 204 });
    if (key === "POST /sites/s1/uploads/u1/finish") return json(201, { deploy, url: "https://atlas.webfy.page" });
    if (key === "DELETE /sites/s1/uploads/u1") return new Response(null, { status: 204 });
    return json(404, { error: "not_found" });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

const calls = (fn: ReturnType<typeof mockFetch>) =>
  fn.mock.calls.map(([url, init]) => ({ method: (init as RequestInit | undefined)?.method ?? "GET", url: String(url), init: init as RequestInit }));

const zipFile = (files: Record<string, string>, name = "site.zip") =>
  new File([zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)]))) as BlobPart], name, {
    type: "application/zip",
  });

function renderPage() {
  render(
    <MemoryRouter initialEntries={["/sites/s1/upload"]}>
      <Routes>
        <Route path="/" element={<h1>Sites home</h1>} />
        <Route path="/login" element={<Login />} />
        <Route path="/sites/:id/edit" element={<h1>Editor route</h1>} />
        <Route path="/sites/:id/upload" element={<UploadPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

const twoFiles = { "index.html": "<h1>hi</h1>", "app.js": "console.log(1)" };

describe("UploadPage", () => {
  beforeEach(() => vi.restoreAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it("redirects a builder site to the editor", async () => {
    mockFetch({}, "builder");
    renderPage();
    expect(await screen.findByRole("heading", { name: "Editor route" })).toBeInTheDocument();
  });

  // CSS shows one of the two: a phone cannot drop a file.
  it("has a drop zone title for a mouse and one for a touch screen", async () => {
    mockFetch();
    renderPage();
    expect(await screen.findByText("Drop a .zip here")).toHaveClass("upload__drop-title--mouse");
    expect(screen.getByText("Choose a .zip")).toHaveClass("upload__drop-title--touch");
  });

  it("goes to /login on a 401 while loading", async () => {
    mockFetch({ "GET /sites/s1": () => json(401, { error: "unauthorized" }) });
    renderPage();
    expect(await screen.findByRole("heading", { name: "Log in" })).toBeInTheDocument();
  });

  it("reads a zip, shows the summary, uploads and shows the live link", async () => {
    const fn = mockFetch();
    renderPage();
    expect(await screen.findByText("Forme Atlas")).toBeInTheDocument();
    await userEvent.upload(screen.getByLabelText("Choose .zip"), zipFile(twoFiles));
    expect(await screen.findByText(/^2 files, /)).toBeInTheDocument();
    const spa = screen.getByRole("checkbox", { name: "Single-page app (send unknown addresses to index.html)" });
    expect(spa).toBeChecked();
    expect(calls(fn).filter((c) => c.method !== "GET")).toHaveLength(0);

    await userEvent.click(screen.getByRole("button", { name: "Upload and publish" }));
    expect(await screen.findByText(/Live at/)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "https://atlas.webfy.page" });
    expect(link).toHaveAttribute("href", "https://atlas.webfy.page");
    expect(screen.getByRole("link", { name: "Back to sites" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("button", { name: "Upload another version" })).toBeInTheDocument();

    const sent = calls(fn).filter((c) => c.method !== "GET");
    expect(sent[0]).toMatchObject({ method: "POST", url: `${API}/sites/s1/uploads` });
    const puts = sent.filter((c) => c.method === "PUT");
    expect(puts.map((p) => p.url).sort()).toEqual([
      `${API}/sites/s1/uploads/u1/file?path=${encodeURIComponent("app.js")}`,
      `${API}/sites/s1/uploads/u1/file?path=${encodeURIComponent("index.html")}`,
    ]);
    for (const p of puts) {
      expect(p.init.credentials).toBe("include");
      expect(new Headers(p.init.headers).get("Content-Type")).toBe("application/octet-stream");
      expect(p.init.body).toBeInstanceOf(Blob);
    }
    const finish = sent[sent.length - 1]!;
    expect(finish).toMatchObject({ method: "POST", url: `${API}/sites/s1/uploads/u1/finish` });
    expect(finish.init.body).toBe('{"spa":true}');
  });

  it("defaults Single-page app to off when there are several HTML files, and sends the toggled value", async () => {
    const fn = mockFetch();
    renderPage();
    await screen.findByText("Forme Atlas");
    await userEvent.upload(
      screen.getByLabelText("Choose .zip"),
      zipFile({ "index.html": "a", "about.html": "b" }),
    );
    const spa = await screen.findByRole("checkbox", { name: /Single-page app/ });
    expect(spa).not.toBeChecked();
    await userEvent.click(spa);
    await userEvent.click(screen.getByRole("button", { name: "Upload and publish" }));
    await screen.findByText(/Live at/);
    const finish = calls(fn).find((c) => c.url.endsWith("/finish"))!;
    expect(finish.init.body).toBe('{"spa":true}');
  });

  it("lists skipped files in a collapsible list", async () => {
    mockFetch();
    renderPage();
    await screen.findByText("Forme Atlas");
    await userEvent.upload(
      screen.getByLabelText("Choose .zip"),
      zipFile({ "index.html": "a", ".DS_Store": "x", README: "y" }),
    );
    const summary = await screen.findByText("Skipped (2)");
    const details = summary.closest("details")!;
    expect(within(details).getByText(".DS_Store")).toBeInTheDocument();
    expect(within(details).getByText("README")).toBeInTheDocument();
  });

  it("shows upload_too_large from a PUT and cancels the upload", async () => {
    const fn = mockFetch({
      "PUT /sites/s1/uploads/u1/file": () => json(413, { error: "upload_too_large" }),
    });
    renderPage();
    await screen.findByText("Forme Atlas");
    await userEvent.upload(screen.getByLabelText("Choose .zip"), zipFile(twoFiles));
    await userEvent.click(await screen.findByRole("button", { name: "Upload and publish" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This upload is over 50 MB.",
    );
    await waitFor(() =>
      expect(calls(fn).some((c) => c.method === "DELETE" && c.url === `${API}/sites/s1/uploads/u1`)).toBe(true),
    );
    expect(calls(fn).some((c) => c.url.endsWith("/finish"))).toBe(false);
  });

  it.each([
    ["a PUT", { "PUT /sites/s1/uploads/u1/file": () => json(404, { error: "not_found" }) }],
    ["finish", { "POST /sites/s1/uploads/u1/finish": () => json(404, { error: "not_found" }) }],
  ] as const)("says the upload was replaced when %s is 404", async (_, overrides) => {
    mockFetch(overrides);
    renderPage();
    await screen.findByText("Forme Atlas");
    await userEvent.upload(screen.getByLabelText("Choose .zip"), zipFile(twoFiles));
    await userEvent.click(await screen.findByRole("button", { name: "Upload and publish" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This upload was replaced by a newer one, maybe in another tab. Your live site wasn't changed.",
    );
  });

  it("shows no_index for a zip without index.html and sends nothing", async () => {
    const fn = mockFetch();
    renderPage();
    await screen.findByText("Forme Atlas");
    await userEvent.upload(screen.getByLabelText("Choose .zip"), zipFile({ "about.html": "a" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("There's no index.html at the top of the upload.");
    expect(calls(fn).filter((c) => c.method !== "GET")).toHaveLength(0);
    expect(screen.queryByRole("button", { name: "Upload and publish" })).not.toBeInTheDocument();
  });

  it("shows the progress bar and Cancel aborts the upload", async () => {
    const fn = mockFetch({
      "PUT /sites/s1/uploads/u1/file": (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
        }),
    });
    renderPage();
    await screen.findByText("Forme Atlas");
    await userEvent.upload(screen.getByLabelText("Choose .zip"), zipFile(twoFiles));
    await userEvent.click(await screen.findByRole("button", { name: "Upload and publish" }));
    expect(await screen.findByText("Uploading 0 of 2")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Uploading 0 of 2" })).toBeInTheDocument();
    expect(screen.getByLabelText("Choose .zip")).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() =>
      expect(calls(fn).some((c) => c.method === "DELETE" && c.url === `${API}/sites/s1/uploads/u1`)).toBe(true),
    );
    expect(await screen.findByRole("button", { name: "Upload and publish" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(calls(fn).some((c) => c.url.endsWith("/finish"))).toBe(false);
  });

  it("shows Live at when Cancel is clicked while the upload is finishing", async () => {
    let resolveFinish!: () => void;
    mockFetch({
      "POST /sites/s1/uploads/u1/finish": () =>
        new Promise<Response>((resolve) => {
          resolveFinish = () => resolve(json(201, { deploy, url: "https://atlas.webfy.page" }));
        }),
    });
    renderPage();
    await screen.findByText("Forme Atlas");
    await userEvent.upload(screen.getByLabelText("Choose .zip"), zipFile(twoFiles));
    await userEvent.click(await screen.findByRole("button", { name: "Upload and publish" }));
    await waitFor(() => expect(resolveFinish).toBeDefined());
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    resolveFinish();
    expect(await screen.findByText(/Live at/)).toBeInTheDocument();
  });

  it("adds a beforeunload listener while uploading and removes it afterwards", async () => {
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    mockFetch();
    renderPage();
    await screen.findByText("Forme Atlas");
    await userEvent.upload(screen.getByLabelText("Choose .zip"), zipFile(twoFiles));
    await userEvent.click(await screen.findByRole("button", { name: "Upload and publish" }));
    await screen.findByText(/Live at/);
    const added = add.mock.calls.filter(([t]) => t === "beforeunload");
    const removed = remove.mock.calls.filter(([t]) => t === "beforeunload");
    expect(added).toHaveLength(1);
    expect(removed.map(([, h]) => h)).toContain(added[0]![1]);
  });
});
