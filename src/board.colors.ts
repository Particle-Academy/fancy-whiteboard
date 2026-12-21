/**
 * The board's CONTENT colours: data, never theme.
 *
 * Each is the default for a colour FIELD on the board's data: `Stroke.color`,
 * `ShapeItem.stroke`, `ConnectorItem.color`, `RemoteCursor.color`. A board is
 * shared, so it must look the same to every collaborator whatever theme their
 * host runs, and a new stroke stores its ink. A user's own colour always wins
 * over these. The chrome around the content (selection, sticky and shape text,
 * the board surface) follows the theme instead, through `--fancy-*` tokens.
 *
 * `*.colors.ts` is the suffix the kit keeps literal by design, and the alignment
 * dashboard's Design card excludes it; tests/theme.test.tsx pins each value.
 */

/** The ink a new stroke stores, and how a stroke with no colour is drawn. */
export const DEFAULT_INK = "#111827";
/** A shape's outline when the shape sets none. */
export const DEFAULT_SHAPE_STROKE = "#334155";
/** A connector's line when it sets none. */
export const DEFAULT_CONNECTOR_COLOR = "#64748b";
/** A collaborator's cursor and name tag when presence gives no colour. */
export const DEFAULT_CURSOR_COLOR = "#3b82f6";
