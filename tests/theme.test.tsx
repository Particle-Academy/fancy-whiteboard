// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Shape } from "../src/components/Shape";
import { Connector } from "../src/components/Connector";
import { CursorLayer } from "../src/components/Cursor";
import { Drawing } from "../src/components/Drawing";
import * as BOARD from "../src/board.colors";
import type { ShapeItem, Stroke } from "../src/types";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
class NoopResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= NoopResizeObserver;

/**
 * Two kinds of colour live on a board, and only one of them is the app's.
 *
 * The CHROME (selection outlines, the sticky and shape text, the board surface)
 * follows the kit's theme: `--fancy-*` tokens, each falling back to the exact
 * colour it painted.
 *
 * The CONTENT is the board's data. A stroke's ink, a shape's outline, a
 * connector's line and a collaborator's cursor are fields on the board's items
 * (`Stroke.color`, `ShapeItem.stroke`, `ConnectorItem.color`, `RemoteCursor.color`),
 * and their defaults must be concrete colours, because a board is shared: it has
 * to look the same to every collaborator, whatever theme their host runs, and a
 * new stroke stores its colour. Those defaults live in `src/board.colors.ts`,
 * which the alignment dashboard's Design card excludes (`*.colors.ts`).
 *
 * The scan is the Design card's (`.ai/tools/alignment-dashboard/collect.mjs`,
 * `scanColours`).
 */
const PALETTE =
    "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const CLASS_RE = new RegExp(
    `(?<![\\w-])(?:[a-z-]+:)*(?:bg|text|border(?:-[trblxy])?|ring(?:-offset)?|outline|divide|from|via|to|fill|stroke|shadow|accent|caret|decoration|placeholder)-(?:${PALETTE})-(?:50|[1-9]00|950)(?:\\/\\d{1,3})?(?![\\w-])`,
    "g",
);
const HEX_RE = /(?<![\w&#])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w])/g;
const COLOR_PROP_RE = /\bcolor=["']([a-z]+)["']/g;

function literalsIn(source: string): string[] {
    const text = source
        .replace(/\/\*[\s\S]*?\*\//g, " ")
        .replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1")
        .replace(/var\(\s*(--fancy-[a-z0-9-]+)\s*,[^)]*\)/g, "var($1)");
    const props = [...text.matchAll(COLOR_PROP_RE)].filter((m) => PALETTE.split("|").includes(m[1] as string)).map((m) => m[0]);
    return [...(text.match(CLASS_RE) ?? []), ...(text.match(HEX_RE) ?? []), ...props];
}

function sourceFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((entry) => {
        const path = join(dir, entry);
        if (statSync(path).isDirectory()) return sourceFiles(path);
        return /\.(tsx?|css)$/.test(path) && !/\.(test|spec)\.tsx?$/.test(path) && !/\.d\.ts$/.test(path) && !/\.colors\.ts$/.test(path)
            ? [path]
            : [];
    });
}

const roots: Root[] = [];
function mount(el: ReactElement): HTMLElement {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    roots.push(root);
    act(() => root.render(el));
    return host;
}
afterEach(() => {
    act(() => roots.splice(0).forEach((r) => r.unmount()));
    document.body.innerHTML = "";
});

const shape = (over: Partial<ShapeItem> = {}): ShapeItem => ({
    id: "sh1", kind: "shape", shape: "rect", x: 0, y: 0, width: 100, height: 60, ...over,
});

describe("theme tokens", () => {
    it("no source file outside board.colors.ts paints a fixed colour", () => {
        const pkg = join(__dirname, "..");
        const found = sourceFiles(join(pkg, "src")).flatMap((file) =>
            literalsIn(readFileSync(file, "utf8")).map((hit) => `${relative(pkg, file).replaceAll("\\", "/")}: ${hit}`),
        );
        expect(found).toEqual([]);
    });

    it("a shape's label is chrome: it reads --fancy-text, falling back to the grey it painted", () => {
        const host = mount(<Shape item={shape({ text: "Label" })} />);
        const text = host.querySelector("text")!;
        expect(text.style.fill).toBe("var(--fancy-text, #1f2937)");
        expect(text.getAttribute("fill")).toBeNull();
    });
});

describe("board content keeps concrete colours", () => {
    it("the defaults are unchanged", () => {
        expect(BOARD.DEFAULT_INK).toBe("#111827");
        expect(BOARD.DEFAULT_SHAPE_STROKE).toBe("#334155");
        expect(BOARD.DEFAULT_CONNECTOR_COLOR).toBe("#64748b");
        expect(BOARD.DEFAULT_CURSOR_COLOR).toBe("#3b82f6");
    });

    it("an unset shape outline, connector, stroke and cursor paint the board's defaults", () => {
        const sh = mount(<Shape item={shape()} />);
        expect(sh.querySelector("rect")!.getAttribute("stroke")).toBe("#334155");

        const cn = mount(<Connector from={{ x: 0, y: 0 }} to={{ x: 10, y: 10 }} />);
        expect(cn.querySelector("line, path")!.getAttribute("stroke")).toBe("#64748b");

        const st: Stroke = { id: "s1", points: [{ x: 1, y: 1 }] };
        const dr = mount(<Drawing width={10} height={10} strokes={[st]} />);
        expect(dr.querySelector("path")!.getAttribute("stroke")).toBe("#111827");

        const cu = mount(<CursorLayer cursors={[{ userId: "u1", x: 0, y: 0 }]} />);
        expect(cu.querySelector("svg path")!.getAttribute("fill")).toBe("#3b82f6");
    });

    it("a user's own colour always wins", () => {
        const sh = mount(<Shape item={shape({ stroke: "#ff00aa" })} />);
        expect(sh.querySelector("rect")!.getAttribute("stroke")).toBe("#ff00aa");
        const st: Stroke = { id: "s1", points: [{ x: 1, y: 1 }], color: "#00ff00" };
        const dr = mount(<Drawing width={10} height={10} strokes={[st]} />);
        expect(dr.querySelector("path")!.getAttribute("stroke")).toBe("#00ff00");
    });
});
