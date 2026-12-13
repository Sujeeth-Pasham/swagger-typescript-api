import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { expect, test } from "vitest";
import { generateApi } from "../src/index.js";

test.each([".eta", ".ejs"])(
  "preserves %s in a template directory name",
  async (ext) => {
    const cwd = await fs.mkdtemp(path.join(os.tmpdir(), "sta-templates-"));
    try {
      const templates = path.join(cwd, `project${ext}`);
      const output = path.join(cwd, "out");
      await fs.mkdir(templates);
      await fs.writeFile(
        path.join(templates, "api.eta"),
        `<%~ includeFile("./endpoints${ext}", it) %>`,
      );
      await fs.writeFile(
        path.join(templates, `endpoints${ext}`),
        'export const endpoint = "<%= it.routes.combined[0].routes[0].raw.route %>";',
      );

      await generateApi({
        templates,
        output,
        silent: true,
        spec: {
          openapi: "3.0.0",
          info: { title: "Example", version: "1" },
          paths: {
            "/pets": { get: { responses: { "200": { description: "OK" } } } },
          },
        },
      });
      const api = await fs.readFile(path.join(output, "Api.ts"), "utf8");
      expect(api).toContain('export const endpoint = "/pets";');
    } finally {
      await fs.rm(cwd, { recursive: true, force: true });
    }
  },
);
