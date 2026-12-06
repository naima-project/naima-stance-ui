---
name: ui-no-chrome-selection
title: "Interface text is not selectable; people select only where they copy"
audience: everyone
strength: must
enforcedBy: ui-selection
verifiedBy: ui-selection
---

Labels, buttons, headings, tabs, menu items and list rows have `user-select: none`: a click or a drag on them selects
nothing. Selection stays where people copy: text fields, the text of messages, and the content of documents (an
`article`, a `pre`, a `code`, or any place marked `data-selectable`). The widget set sets this once for its controls.

The check `selection` reads the computed `user-select` of every label, button, summary, heading, table header, tab, menu
item and navigation entry of each configured page and state, outside those places, and refuses each one that can be
selected.

## Why

a drag across a button label that paints it blue, or a double click that selects a heading, tells the person the screen
is a web page. Selection is for copying, and only content is copied.
