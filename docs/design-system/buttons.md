# Button Design System

## Overview

This is the official guide for buttons and action controls in mis-lukas. It defines which variant to use, how each state behaves, and what makes a control accessible. See the [visual reference](buttons.html) for examples in light and dark mode.

## Principles

- Use the shared `Button` component. Choose variants by action priority and intent, and give each related group one prominent primary action.
- Use semantic theme tokens so controls stay consistent across light and dark mode. Keep paired actions the same size; use emphasis to distinguish them.
- Make controls understandable without hover or color alone. Provide clear labels, visible keyboard focus, and accessible names for icon-only actions.
- Keep actions, navigation, selection, and status distinct. Use the appropriate semantics for each.

## Choosing an action

| Variant             | Use it for                                                                                         | Guidance                                                                                                                  |
| ------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `default` (primary) | The main action in a page section or form, such as Save or Add expense                             | Use one prominent primary action in a related action group.                                                               |
| `secondary`         | A safe supporting action, such as Cancel or End expense                                            | Use when the action matters but should not compete with the main action.                                                  |
| `outline`           | A lower-emphasis action outside a primary action group, such as Previous or Add subcategory        | Use when a visible boundary helps distinguish the control from surrounding content.                                       |
| `ghost`             | Low-emphasis actions in dense areas, such as a settings navigation row or a compact toolbar action | Reserve for places where persistent button surfaces would add visual noise.                                               |
| `destructive`       | A final, confirmed destructive action, such as Delete expense                                      | Keep destructive color for the action that commits the deletion; a confirmation dialog should state what will be removed. |
| `destructive-soft`  | A destructive row action that opens a confirmation, such as Delete subcategory                     | Use a soft red surface and a red icon; reserve solid red for the final action.                                            |
| `success`           | An action that marks a successful outcome, such as Mark paid                                       | Keep persistent success status separate from the action button.                                                           |
| `link`              | An action that belongs in a sentence or reads like a text link                                     | Prefer a real link for navigation; use a button only when it performs an action.                                          |

## Sizes and icons

Primary and secondary buttons presented as a pair must have the same overall dimensions, including width, height, horizontal padding, font size, and weight. Their hierarchy comes from surface and emphasis, not size. Use the shared default size (36px tall) for regular actions; when a whole compact context calls for small buttons (32px), keep paired actions equally sized there too. Prefer labeled icons for common actions when they improve recognition: use a 16px icon, an 8px gap, and the same dimensions as the text-only variant. Reuse the app's Lucide action icons (`Undo2`, `Check`, `Pencil`, and `Trash2`) so their shapes match existing screens. Give every icon-only button a visible surface through its variant (outline, secondary, success, or destructive); do not leave icon actions as unfilled text-only glyphs. Use a 36 × 36px target (28 × 28px only in compact rows), and give each one a specific accessible name, such as “Delete Groceries,” rather than “Delete.”

## Control shape and radius

Use a small role-based radius scale for consistency:

| Radius          | Apply to                                                                                                    |
| --------------- | ----------------------------------------------------------------------------------------------------------- |
| `8px`           | All standard buttons and icon buttons, inputs, selects, and the outside of segmented controls               |
| `6px`           | Individual options inside a segmented control                                                               |
| Pill (`9999px`) | Compact filter chips and status badges, where the capsule shape signals a discrete selected value or status |
| `12px`          | Cards and larger content surfaces                                                                           |

Keep primary, secondary, outline, ghost, and destructive buttons the same shape. Do not make filter chips square solely to match buttons: use the pill shape consistently for that distinct control pattern. Store these as shared radius tokens instead of repeating ad hoc pixel values.

## Primary interface color

Teal is the current interface primary, distinct from the green reserved for success and paid states. The logo is a separate branding decision.

| Role            | Light theme | Dark theme | Foreground contrast                                                                   |
| --------------- | ----------- | ---------- | ------------------------------------------------------------------------------------- |
| Primary         | `#0F766E`   | `#5EEAD4`  | `#FFFFFF` on light: 5.47:1; `#042F2E` on dark: 9.78:1                                 |
| Primary hover   | `#115E59`   | `#99F6E4`  | White on light: 7.58:1; dark teal text on dark                                        |
| Focus indicator | `#0F766E`   | `#5EEAD4`  | 5.47:1 on white and 13.38:1 on the dark app background; 2px outline with a 2px offset |

Create and save actions share the primary variant. Any future change to the palette must preserve readable labels and visible focus indicators in both themes, and keep primary distinct from green success feedback.

### Green actions and status

Green is reserved for success actions and status. Edit and Save use the normal action hierarchy. Use the Success button for “Mark paid.” To indicate a paid amount, use the shared `PaidStatusIcon` immediately to its left in Fixed Expenses and General Report: a 12px check in a 20px circle using the success-status colors. It is not interactive and has an accessible name of “Paid” with no visible text label. Use Secondary for Edit icon actions at both sizes and Outline for Undo. In dense rows, give Delete a soft destructive background and red icon; reserve the solid destructive fill for the final Delete action in a confirmation.

In General Report, a paid amount that differs from the expected amount uses an exclamation mark instead of the check. Keep the 12px glyph and 20px circle, and use the warning-status colors (light: `#fef3c7` fill / `#92400e` glyph; dark: `#713f12` fill / `#fde68a` glyph). The cell keeps its normal background. The accessible name is “Paid amount differs from expected.”

## Button states

Document these states side by side for each variant where they apply:

| State         | Behavior                                                                                                                                                                                       |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rest          | Show the normal surface, label, border, and icon colors.                                                                                                                                       |
| Hover         | Add a restrained surface or color change; preserve readable foreground contrast. Hover must not be the only indication that an action exists.                                                  |
| Focus-visible | Show a clearly visible ring for keyboard navigation. Use the shared ring token for ordinary actions and a semantic ring token for destructive or success actions when needed.                  |
| Pressed       | Show a brief active response so pointer and touch activation are perceptible.                                                                                                                  |
| Disabled      | Prevent activation and communicate the unavailable state. Keep text legible enough to understand why the control is present; do not rely on opacity alone where it makes the label unreadable. |
| Loading       | Prevent duplicate submission, expose `aria-busy="true"`, and show a spinner with a clear label such as “Saving…”. Keep the control's width stable where practical.                             |

For icon-only buttons, retain the accessible name in every state. If the action is unavailable, provide nearby help text or a tooltip when the reason is not otherwise clear.

Use `IconButton` for a short tooltip on hover and keyboard focus. Pass a more specific accessible name when the action targets a record: for example, “Delete” in the tooltip and “Delete Groceries” as the accessible name. Use `EditIconButton` for the same Secondary background at both 36px and 28px.

## Tokens and implementation

The project already centralizes theme colors in `resources/css/app.css` and maps them into the shared `Button` variants in `resources/js/components/ui/button.tsx`. Continue that pattern:

- Use `primary` / `primary-foreground`, `secondary` / `secondary-foreground`, `background`, `accent` / `accent-foreground`, `destructive`, and `ring` for the standard variants.
- Use `PendingButton` with the form’s processing state for dashboard mutations. Keep the existing accessible name on icon-only actions.
- Use the shared success surface, foreground, hover, and focus tokens for success actions in both themes. Keep warning and success status colors in their own tokens.
- Keep per-screen layout choices such as full width in the screen layout, not as a new color or semantic variant.
- Prefer `variant` and `size` on `Button` over page-level color overrides. If a genuinely new semantic role is needed, add it centrally and describe its use here.

Before adopting token pairs, measure text contrast in both light and dark themes. Aim for WCAG AA contrast for regular text; ensure focus indicators and control boundaries remain perceivable against adjacent surfaces. Record measured contrast for the button label and focus ring in the visual reference.

## Keep these controls separate

Use these patterns for controls that are not action buttons:

- **Tabs and segmented selection:** use Tabs for switching panels or ToggleGroup for in-place selection. For URL-based views such as the report year, use segmented links and mark the active link with `aria-current="page"`.
- **Filter chips:** use Toggle or ToggleGroup when they select or toggle a filter; use Badge only for non-interactive status or metadata.
- **Sidebar and menu items:** document as navigation patterns. Use links for navigation and menu-item semantics for commands inside menus.
- **Inline text links:** use anchors for navigation and buttons for in-place actions.

This separation keeps `Button` focused on actions rather than encoding every clickable thing in the dashboard.

## Maintenance

When changing a shared variant, token, or interaction, update this guide and the [visual reference](buttons.html#states) together. Verify keyboard focus, loading behavior, and contrast in both themes. The [legacy inventory](buttons-legacy-version.html) is a historical snapshot, not guidance for new work.
