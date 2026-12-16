import epub from "epubjs";
import "../vendor/foliate-js/view.js";

const evidence = document.querySelector("#evidence");
const host = document.querySelector("#reader");
const expected = "Read between the lines.";
const cfiKey = "libreshelf-spike-range";
let closeReader = () => {};
let sessionRoot;

function record(check, status, detail = "") {
  evidence.append(JSON.stringify({ check, status, detail }) + "\n");
  console.log(check, status, detail);
}

function assert(condition, detail) {
  if (!condition) throw new Error(detail);
}

async function check(name, action) {
  try {
    record(name, "PASS", await action());
  } catch (error) {
    record(name, "FAIL", String(error));
  }
}

function phraseRange(doc) {
  const p = doc.querySelector("#passage");
  const last = p.lastChild;
  const range = doc.createRange();
  range.setStart(p.firstChild, 0);
  range.setEnd(last, " the lines.".length);
  assert(range.toString() === expected, "range did not cross the inline emphasis");
  return range;
}

function searchSection(section, query) {
  if (!query.trim()) return [];
  const doc = section.document;
  const body = doc.querySelector("body");
  if (!body) return [];

  const walker = doc.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let length = 0;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.length) continue;
    nodes.push({ node, offset: length });
    length += node.length;
  }

  const text = nodes.map(({ node }) => node.data).join("");
  const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu");
  const results = [];
  let start = 0;
  let end = 0;
  for (const match of text.matchAll(pattern)) {
    const last = match.index + match[0].length - 1;
    while (nodes[start + 1]?.offset <= match.index) start++;
    while (nodes[end + 1]?.offset <= last) end++;
    const range = doc.createRange();
    range.setStart(nodes[start].node, match.index - nodes[start].offset);
    range.setEnd(nodes[end].node, last + 1 - nodes[end].offset);
    results.push({ cfi: section.cfiFromRange(range), excerpt: range.toString() });
  }
  return results;
}

async function createEpubJs(root) {
  const bookRoot = new URL(root, location.href);
  const book = epub(bookRoot.href, { openAs: "directory" });
  await book.ready;
  // The iframe's CSP blocks the <base> element injected by epub.js.
  book.spine.hooks.content.register((doc, section) => {
    for (const link of doc.querySelectorAll('link[rel="stylesheet"][href]')) {
      const stylesheet = new URL(link.getAttribute("href"), section.url);
      if (stylesheet.origin === bookRoot.origin && stylesheet.pathname.startsWith(bookRoot.pathname)) {
        link.setAttribute("href", stylesheet.href);
      } else {
        link.remove();
      }
    }
  });
  const rendition = book.renderTo(host, {
    width: 780,
    height: 450,
    allowScriptedContent: false,
  });
  closeReader = () => book.destroy();
  await rendition.display();
  return {
    goto: (target) => rendition.display(target),
    toc: (await book.loaded.navigation).toc.map((entry) => entry.href),
    document: () => rendition.getContents()[0].document,
    cfi: (range) => rendition.getContents()[0].cfiFromRange(range),
    resolve: (cfi) => book.getRange(cfi),
    resize: () => rendition.resize(620, 450),
    typography: () => rendition.themes.fontSize("140%"),
    search: async (query) => {
      const results = [];
      for (const section of book.spine.spineItems) {
        await section.load(book.load.bind(book));
        results.push(...searchSection(section, query));
      }
      return results;
    },
  };
}

async function createFoliate(root) {
  const response = await fetch(root + "sanitized.epub");
  assert(response.ok, "sanitized archive unavailable");
  const view = document.createElement("foliate-view");
  view.style.width = "780px";
  view.style.height = "450px";
  host.append(view);
  let current;
  view.addEventListener("load", (event) => { current = event.detail; });
  await view.open(new File([await response.arrayBuffer()], "sanitized.epub"));
  await view.goTo(0);
  closeReader = () => { view.close?.(); view.remove(); };
  return {
    goto: (target) => view.goTo(target),
    toc: (view.book.toc ?? []).map((entry) => entry.href),
    document: () => current?.doc,
    cfi: (range) => view.getCFI(current.index, range),
    resolve: async (cfi) => {
      const target = view.resolveNavigation(cfi);
      return target.anchor(current.doc);
    },
    resize: () => { view.style.width = "620px"; },
    typography: () => view.renderer.setStyles("p { font-size: 140% !important; }"),
    search: async (query) => {
      const results = [];
      for await (const result of view.search({ query })) {
        if (result.cfi || result.subitems?.length) results.push(result);
      }
      return results;
    },
  };
}

async function reset() {
  closeReader();
  host.replaceChildren();
  if (sessionRoot) {
    await fetch(sessionRoot + "close", { method: "POST" });
    const revoked = await fetch(sessionRoot + "EPUB/book.opf");
    record("revoked session", revoked.status === 404 ? "PASS" : "FAIL", revoked.status);
  }
  sessionRoot = undefined;
}

async function run(engine, fixture) {
  evidence.replaceChildren();
  record("begin", "NOT TESTED", { engine, fixture });
  await reset();
  const response = await fetch("/probe/open/" + fixture, { method: "POST" });
  if (fixture === "traversal") {
    record("unsafe archive rejected", response.status === 422 ? "PASS" : "FAIL", response.status);
    return;
  }
  assert(response.ok, "asset session was not opened");
  sessionRoot = (await response.json()).root;
  await check("manifest boundary", async () => {
    const absent = await fetch(sessionRoot + "outside-manifest.txt");
    const packageResponse = await fetch(sessionRoot + "EPUB/book.opf");
    assert(absent.status === 404 && packageResponse.ok, "unexpected asset status");
    assert(packageResponse.headers.get("cache-control") === "no-store", "missing no-store");
    return { absent: absent.status, package: packageResponse.status, cache: packageResponse.headers.get("cache-control") };
  });
  const reader = await (engine === "epub.js" ? createEpubJs(sessionRoot) : createFoliate(sessionRoot));
  await check("TOC fragment", async () => {
    const target = reader.toc[0];
    assert(target?.endsWith("#passage"), "TOC did not preserve fragment");
    await reader.goto(target);
    assert(reader.document()?.getElementById("passage"), "TOC destination missing");
    return target;
  });
  await check("relative CSS", () => {
    const doc = reader.document();
    const p = doc.getElementById("passage");
    const style = doc.defaultView.getComputedStyle(p);
    const ratio = parseFloat(style.lineHeight) / parseFloat(style.fontSize);
    assert(Math.abs(ratio - 1.5) < 0.05, `expected line-height ratio 1.5, got ${style.lineHeight} / ${style.fontSize}`);
    return ratio;
  });
  await check("search crosses em", async () => {
    const query = "Read between the";
    const hits = await reader.search(query);
    assert(hits.length > 0, "phrase search did not cross inline markup");
    if (engine === "epub.js") {
      const match = await reader.resolve(hits[0].cfi);
      assert(match?.toString() === query, "search result did not resolve to the matching phrase");
    }
    return hits.length;
  });
  await check("range CFI", async () => {
    const generated = reader.cfi(phraseRange(reader.document()));
    const saved = localStorage.getItem(cfiKey);
    if (!saved && engine === "epub.js" && fixture === "m0") localStorage.setItem(cfiKey, generated);
    const cfi = saved || generated;
    async function verify() {
      const range = await reader.resolve(cfi);
      assert(range?.toString() === expected, "CFI resolves to a different range");
    }
    await verify();
    await reader.resize();
    await verify();
    await reader.typography();
    await verify();
    return { cfi, reusedSavedRange: Boolean(saved) };
  });
  if (fixture === "scripted" || fixture === "passive") {
    await check("sanitized publication DOM", () => {
      const doc = reader.document();
      assert(!doc.documentElement.dataset.bookScriptRan, "book script marker was set");
      assert(!doc.querySelector("script, img, style"), "fixture payload survived sanitation");
      return "fixture payload absent";
    });
  }
  await reset();
}

document.querySelector("#run").addEventListener("click", async () => {
  try {
    await run(document.querySelector("#engine").value, document.querySelector("#fixture").value);
  } catch (error) {
    record("probe execution", "FAIL", String(error));
  }
});

if (new URLSearchParams(location.search).has("auto")) {
  const result = [];
  const fixtures = import.meta.env.VITE_ORIGINAL_FIXTURE_ONLY === "true"
    ? ["m0"]
    : ["m0", "scripted", "passive", "traversal"];
  for (const engine of ["epub.js", "foliate-js"]) {
    for (const fixture of fixtures) {
      try { await run(engine, fixture); }
      catch (error) { record("probe execution", "FAIL", String(error)); }
      result.push({ engine, fixture, evidence: evidence.textContent });
    }
  }
  await fetch("/probe/result", { method: "POST", body: JSON.stringify(result) });
}
