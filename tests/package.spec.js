// Checks on the extension package and the files that must stay in step with it.
import fs from "node:fs";
import path from "node:path";
import { test, expect, ROOT } from "./helpers/popup.js";

const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const manifest = JSON.parse(read("manifest.json"));

test("manifest is a valid Manifest V3 extension", () => {
  expect(manifest.manifest_version).toBe(3);
  expect(manifest.name).toBe("Home Theater Remote");
  expect(manifest.version).toMatch(/^\d+\.\d+\.\d+$/);
  expect(manifest.description.length).toBeLessThanOrEqual(132);
  expect(manifest.permissions.sort()).toEqual(["sidePanel", "storage"]);
  // Host access must stay optional: nothing is granted at install.
  expect(manifest.host_permissions).toBeUndefined();
  expect(manifest.optional_host_permissions).toEqual(["http://*/*"]);
  expect(manifest.content_scripts).toBeUndefined();
});

test("every file the manifest points to exists", () => {
  const files = [
    manifest.action.default_popup,
    manifest.side_panel.default_path,
    ...Object.values(manifest.icons),
    ...Object.values(manifest.action.default_icon),
  ];
  for (const f of files) expect(fs.existsSync(path.join(ROOT, f)), f).toBe(true);
});

test("panel.html is popup.html with the panel layout", () => {
  expect(read("panel.html")).toBe(read("popup.html").replace("<body>", '<body class="panel">'));
});

test("no inline scripts or remote code in the pages", () => {
  for (const f of ["popup.html", "panel.html"]) {
    const html = read(f);
    expect(html).not.toMatch(/<script>(?!\s*<\/script>)/);
    expect(html).not.toMatch(/<script[^>]+src="https?:/);
    expect(html).not.toMatch(/\son[a-z]+="/); // onclick= etc.
  }
  expect(read("popup.js")).not.toMatch(/\beval\(|new Function\(/);
});

test("store listing matches the manifest", () => {
  const listing = read("CHROMEWEBSTORE.md");
  expect(listing).toContain("```\n" + manifest.name + "\n```");
  expect(listing).toContain("```\n" + manifest.description + "\n```");
  expect(listing).toContain(`| ${manifest.version} |`);
});

test("changelog has an entry for this version", () => {
  expect(read("CHANGELOG.md")).toContain(`## ${manifest.version} `);
});

test.describe("Firefox package", () => {
  test("manifest swaps the side panel for a sidebar and adds Firefox's settings", async () => {
    const { firefoxManifest, GECKO_ID } = await import("../scripts/manifests.mjs");
    const ff = firefoxManifest(manifest);
    expect(ff.side_panel).toBeUndefined();
    expect(ff.permissions).toEqual(["storage"]);
    expect(ff.sidebar_action.default_panel).toBe("panel.html");
    expect(ff.browser_specific_settings.gecko).toEqual({
      id: GECKO_ID,
      strict_min_version: "140.0",
      data_collection_permissions: { required: ["none"] },
    });
    expect(ff.browser_specific_settings.gecko_android.strict_min_version).toBe("142.0");
    // Everything else is shared with Chrome.
    for (const k of ["name", "version", "description", "action", "icons", "optional_host_permissions"]) {
      expect(ff[k]).toEqual(manifest[k]);
    }
  });

  test("Firefox listing matches the manifest", () => {
    const listing = read("FIREFOX-ADDONS.md");
    expect(listing).toContain("```\n" + manifest.name + "\n```");
    expect(listing).toContain(`| ${manifest.version} |`);
  });
});
