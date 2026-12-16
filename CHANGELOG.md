# Changelog

## Unreleased

### The interface speaks for itself with scarce, essential text

Rule 30 is now `ui-scarce-essential-text`: no heading is a question, a heading is a short noun of at most three words, no
sentence explains a screen at rest (help a person truly needs sits behind an (i)), labels are terse, and a screen at rest
shows at most 25 words outside its data, which the page marks with `data-data`. It replaces
`ui-views-state-their-questions`, which asked every view to state its questions at its top; that rule is gone. It is a
convention agents verify by review and record with `naima reviewed`, and a project holds it with a browser test of its
own over every screen.

### Overlay scrollbars in every document, WebKit included

`overlayScrollbars` (`src/lib/scrollbars.ts`, copied to `<to>/scrollbars.ts`) sets the overlay scrollbars of rule 29 in
one document: their styles, and the mark on a box while it scrolls. The scaffold, the gallery and the demo call it for the
page; a frame the app serves calls it for its own document. In WebKit, which has no `scrollbar-color`, the system's own overlay
scrollbars are kept; where the system draws classic ones, there at all times, the scrollbar pseudo-elements draw them
instead, hidden at rest, so the desktop app's web view no longer shows a permanent scrollbar. The new check `scrollbars` refuses, in the page and in each of its frames, a box that
draws the engine's scrollbar, shows it at rest, or shows none while it scrolls; the rule is enforced by it.

### The usage of `naima stance-ui adopt` and its documented options agree

The usage line now names `--scaffold` (with `--no-scaffold`), which was documented and not in it, and the options `--own` and `--disown`, which were in the usage and not documented, are documented.

### Adoption fixes

An update of a project that has adopted the stance never writes the scaffold's demo files (the counter machine and its test)
back; the scaffold is laid down on the first adoption, and `--scaffold` asks for it again. The widget set's plain modules
(`popover.ts`, `anchor.ts`, `anchor.css`) are copied beside its components and named in the project's check
configuration, so the widgets that import them pass `component-imports` and build. The scaffold's page loads the set's
`controls.css` and `text-scale.css`, so interface text is not selectable. The check `layout-in-css` accepts the reader's
text size written to the document's root, which is what the zoom does.

### Zoom and reload

`Zoom` (`src/lib/zoom/`, copied to `<to>/zoom/`) is the standard zoom of an app: Cmd or Ctrl with +, - and 0 move the
reader's text size along a ladder from 80% to 300%, scaling the type and everything sized in rem (the layout reflows up
to its maximum width, the page is not scaled as a picture), set on the root as a percentage with `--text-scale`; the
level is kept per user. Cmd or Ctrl R asks the app to reload its data through `reload`, never the page, so local UI state
stays. `ZoomIndicator` shows the level briefly as a status. `documentZoom`, `savedZoom` and `listenZoomKeys` wire a page.

### Compact controls for a fine pointer

`Button` and `Dropdown` take `density="compact"`: under a fine pointer (a mouse or pen) the control is `--size-compact`
tall (1.9rem, a new token in every mood board) instead of the control size; under a coarse pointer it keeps the touch
size, so the finger rule holds. `Button` takes `pressed` to be a toggle (drawn with the accent, `aria-pressed`). A
`Dropdown` choice takes `hint` (quiet text at the row's end), `group` (a heading before it) and `rule` (a separator).

### An update asks nothing the project has already answered

`adopt` on a project that has the stance no longer stops on every file the project changed. A file only the project changed
is kept; a file only the stance changed is updated; a file both changed is merged three ways, over the copy the record
holds, and only a real conflict stops the update, with nothing written, naming the files. `--own <paths>` records files or
folders the project owns on purpose (its desktop shell under its own name, the mood board it chose) in `stance-ui.json`
under `owned`: updates leave them alone and never ask about them, `status` does not report them, `--disown` takes them back.
`--force` still overwrites. The pin in the project's `naima.json` moves only once the copy has succeeded.

### One filter in the list, spans of days, chapters, compact rows and a second line

`List` filters by three kinds of thing, all in its one `view`: the values of a facet, the spans of days of a `Range`
(`spec.ranges`: the day an item was filed, told or closed; offered as Any time and the last 7, 30 and 90 days, in Adjust and
on the status line), and the words searched. `dayGrouping` groups by day, the newest first, under a chapter heading for each
month or year (a `chapter` on a group); the headings are not places for the cursor. `compact` draws a thinner row, and
`spec.second` a quiet second line under the title.

### Actions are words, not boxes

The study widgets drop the pill with an icon in its disc. `Action` is a short verb set in the page's type, an optional
quiet glyph before it, a hairline under it on hover and focus; primary is the accent's ink, kept for the one main action
of a place. What it does, and why it is disabled, are said on hover and to screen readers, never inside it: `detail` no
longer draws anything, and a disabled action no longer writes its reason under its label. `Segmented` is a row of words,
the chosen one underlined in the accent. `Menu` is new: actions used now and then behind a quiet word or the three dots
of "more", with names, arrow keys and Escape. `Mosaic` shows a card's handle, maximise and close only on hover and
focus, titles its cards in the page's type, and puts the closed cards and Reset the layout in one Layout menu; its row
takes the page's own `lead` and `trail` (the old `closedRow` is gone). `Graph` floats its view tools over the drawing's
corner, shown on hover and focus.

### The UI card's runtime is the stance's

`src/lib/uicard/` (copied to `<to>/uicard/`) holds what a project's card page needs to show its app in Naima's UI tab.
`Card` mounts the app on a store of its own and walks it along the road the tab posts, through the machine's input
methods, after the inputs that bring the app to the machine's place; it reports the person's steps on the real
controls (`acted`) and the inputs the model refuses (`refused`). `Pictures` draws the Every state card: each state the
tab posts as a small picture of the app walked along that state's road, a few at a time, kept while the frame lives;
a click posts `pick`. Given the project's registry of transitions, both name each step by the element that offers it
(`stepNames`), sent with `loaded`. `memoryStorage()` stands in for browser storage, which the card's opaque origin
lacks.

### The one list keeps views under a name

A person keeps the filters, the sort, the grouping and the columns on the page under a name, picks one again and
deletes one. The list offers views when it is given `saved` (bindable), and the caller keeps them, per project. The
words searched and the folds are not kept. Its model is `models/list/views.mcrl2`, with three properties, and its plain
part is in `list.ts` (`saveView`, `pickView`, `dropView`, `appliedView`, `readViews`), tested in `test/list.test.ts`.
The quiet status line of Naima's list (`quiet`, `slice`) is part of the widget now, as it is used there.

### The study widgets and the one list are parts of the widget set

`src/lib/components/study/` (Action, Segmented, Graph with its layouts and routing, Timeline, Sequence, StateTable,
Editor with mCRL2 highlighting, Mosaic and the named diagrams) and `src/lib/components/list/` (List, its plain part and
rows) come from Naima's Models tab and main UI, with their tests (`test/study.test.ts`, `test/study-layout.test.ts`,
`test/list.test.ts`), the models of the mosaic's drag and of the list's cursor (`models/`) and an entry each in the
gallery. A project takes them with `adopt --parts study,list`, which adds the packages they need and, in a new
`stance-ui.json`, chooses Lucide's icons and names their drawings; one that has made the stance its own takes them with
`adopt --only src/lib/components/study,src/lib/components/list`, which copies only those files and records the commit
each came from. Draggable reports a drag's travel (`ontravel`), draws as a thin bar (`slim`), takes a click (`onpress`)
and can leave its step buttons out (`buttons`); Pannable slides a handle (`onslide`), pans a window it does not scroll
(`onpan`) and pinches (`onpinch`); Icon no longer fills an outline icon. The mood boards gain `size-target`,
`size-touch`, `size-dot`, `size-w-8` to `size-w-24`, `font-size-2xs`, `font-size-xs` and the see-through colours
`border-soft`, `surface-soft`, `accent-tint`, `accent-line` and `on-accent-soft`. The `component-imports` check lets a
component import the widget set's own plain modules.

### The study widgets and the list pass the stance's own browser checks

Their gallery entries now pass the checks on every mood board. Every control is a whole control under a finger (44 CSS
px at a coarse pointer): the toolbars of the graph and the timeline, the segments of a choice (each button is as tall as
the capsule, its lit part a fill inset by a border), the mosaic's tools, handles, gutters and junctions, and the list's
search, chips, sort, columns and headings. The mosaic is a grid of its two sides at their ratio, so that a mosaic given no
height takes the height its cards need at that ratio; a card no longer clips its bar. The timeline's states and steps are
buttons of their own (the steps carry their words in their names, the branch is no part of a step), its drawing is a
group and no image, and it scrolls to keep the current state and the steps ahead in view. A graph under a finger starts at
its own size and pans. The editor loads CodeMirror when it is about to be seen, keeps its stylesheet in a shadow root,
shows a focus ring on its box, and lets Tab leave it (Ctrl-M turns Tab indenting on). The state table's rows are as high
as a target and wrap name over value in a narrow card, its quiet words keep their contrast, and a note is no longer
clipped to a line. The list's column chooser opens only when its box does. With more contrast asked for, nothing in these
widgets fades.

### The check `layout-in-css` holds the rule that layout is the browser's

A script that writes a layout property of an element's style, or a measured size (getBoundingClientRect, offset, client
and scroll sizes, the window's, a ResizeObserver entry, a measuring binding) that reaches a `style:` directive, a style
attribute or an `<svg>`'s box, is refused. A drawing's coordinates inside an SVG, a pointer's travel in a drag's
handlers and scrolling stay allowed.

### The transitions check follows a store taken apart where it is made

`const { m } = useStore<AppStore>()` binds its machines like `const store = useStore(); const { m } = store`: the
component's calls through them are checked against the registry and seen by the affordances cross-check. A member of a
machine that is neither a transition nor plumbing, and is used as a value (a getter or a field), is a read and passes;
one that is called, or handed to an event as itself, must be a transition or `@internal`.
`check.transitions.pageMachines` names machines a page holds in a store of its own (the state explorer's), which the
check leaves alone.

### Every action a person can take declares its affordance, and the check `affordances` holds it

A new rule, `ui-affordances`: each transition a person takes says with `@affordance` (on the method, or on its class)
the element that offers it, its cue at rest, on hover or focus and on touch, and how a person discovers one that shows
nothing at rest; `@affordance none: why` marks one no person takes. A kind of the widget set (`button:`, `link:`,
`menu:`, `key:` and others) gives its cues by itself. The registry carries each affordance, and the check `affordances`
(Naima check `ui-affordances`) refuses a person's transition with none, a missing cue, a cue invisible at rest with no
way to discover it, and a transition said to be no person's that a component calls from an event handler. Registries
generated before this change differ in their header: run `deno task transitions` again.

### The registry says the kind of each transition and the values of its arguments; a project may read its machines itself

Each entry of the registry now carries its `kind` (`model` with the model's name for a machine generated from a model,
else `code`) and, for an argument typed as a union of strings, its `values`; the file declares its `Arg` and
`Transition` types. `check.transitions.reader` names a module of the project that reads the store's machines with the
compiler's types, for a store whose machines the sources do not show by name; the stance keeps rendering the registry,
requiring comments and checking the components. A component may call a method tagged `@internal` (plumbing, no
transition, no agent's) and may use a machine a machine holds (`item.answering`).

### The transitions check reads machines made by factories and machines nested in machines

The one-machine-per-file check used to find only `createStore({ name: new Machine() })`. It now also follows a factory
function (in the store file or another file of the app, also one that is given a function making the machine) and the
machines a machine holds: a field, a constructor's assignment, or a method that makes one by an argument. Each class is
declared once, in one file, and the store may make it many times; a nested machine is checked through its parent and
named by its path (`features.gantt`). The agent's `transition` tool calls a nested machine by that path.

### The landing report never reads a dead checker as a clean run, and shows its progress

A checker that prints no findings, or exits with anything but 0 or 1, now refuses the landing as one that could not run,
where it used to count as a run with no findings. `check --progress` writes a line to stderr at each stage and each page
(building, static checks, the browser checks on a page and state, the total), and the landing report passes it to the
landing's log, so a run of many minutes is seen to move.

### The platforms check reads no translated word from quser

`desktopSignedIn` told a signed-in desktop by the English word `Active` in `quser`'s state column, which a Windows in
another language translates (`Attivo`). It now takes a session as connected when it has a session name (`console`,
`rdp-tcp#2`), which a disconnected session lacks.

### The budget check serves the pages compressed

The browser checks serve the app's pages as a real server does: text files (HTML, JavaScript, CSS, JSON, SVG)
gzip-compressed when the browser sends `Accept-Encoding: gzip` (`checks/serve.ts`). The largest-paint time of the mobile
profile is measured over the slow network, and it now counts the same compressed transfer as the size budget, instead of
about three times the bytes.

### Agent parity: the user and an agent do the same things

Rule 27 says every change of the UI is a transition of a machine, in its own `.svelte.ts` file, and agents call those
same transitions. `deno task transitions` generates the registry from the machines (machine, name, arguments, what it
does; `@sequence` marks a named sequence of transitions, `@person` one for a person alone). When a project says yes to
MCP, `adopt --mcp` scaffolds the registry, the agent endpoint (`platform/agent-endpoint.ts`, the channel over the
bridge's feed `agent` and command `agent-answer`), the page's `serveAgent` (`src/lib/agent/agent.ts`) and an entry
`server/mcp.ts` with three tools, `store`, `transitions` and `transition`, beside the bridge's own read tool; `--mcp`
now takes the web server along. The checks `transitions` and `agent-endpoint` (`ui-transitions` and `ui-agent-endpoint`
in Naima) refuse a stale registry, a transition without a comment, a component that calls anything but a registered
transition, and an MCP server file that imports app logic. The demo has a `focus` machine of such sequences.

### The project chooses its icon set

The design method has a new step, icons, between typography and widget shapes. The owner chooses one of five predefined,
published open icon sets (Lucide, Phosphor, Tabler Icons, Heroicons, Material Symbols, listed with their licences and
Svelte packages in `checks/icons.ts` and the method), compared as prototypes of the app's own icons. The choice is
recorded in the design record and as `check.icons` in `stance-ui.json`. The new `icons` check (`ui-icons` in Naima, also
run by the hook) refuses an icon from outside that set in a component: another icon library or icon font, an imported
SVG file, or inline SVG, except in the components listed under `check.icons.drawings`. The rule
`ui-icons-from-chosen-set` states it.

### The project's own Rust, installed without admin rights

The project pins its Rust in `rust-toolchain.toml`, and `deno task toolchain` (`naima stance-ui toolchain` in a project)
installs it, with its targets, into `.stance-ui/rust/`. rustup-init's SHA-256 is checked before it runs. What needs
admin rights is looked for, not installed, and the command that installs it is printed. On Windows, Smart App Control is
reported. The platforms check builds with this Rust first, and from a Windows session with no desktop it launches the
app through a scheduled task in the desktop session. `adopt --tauri` writes the stance's `rust-toolchain.toml` into a
new project.

### The design method asks which features the designs promise

Before a step of the design method closes, and before each screen is accepted, the agent lists the features the chosen
design shows that the app does not have yet, asks the owner which are to be built and confirms each answer. The
decision's entry lists them as promised or only illustrative, and in a Naima project each promised one is filed as a
feature item. `method/design.md`, the skill and the rule on proposing the method say so.

### The landing report records nothing

The landing report runs the checks with `--no-record`, so a landing leaves no `stance-ui.checked.json` in the checkout
it looked at. It is marked `heavy`, so a landing on a development line runs it only on the declared landing host.

### Paths on Windows

The checks, the hook, the scripts and the tests make paths with the operating system's own rules instead of POSIX ones:
a module's folder comes from its file URL, and a Windows path such as `C:\app` is absolute to them.

### The platforms check serves an app's backend on the web

`stance-ui.json`'s `check.platforms.web` names a module whose `handlers` and `feeds` the stance's server answers the
bridge with while the web platform's page runs, so that an app with a backend, or a stand-in for it, passes its
end-to-end script in the browsers too.

### The bridge carries feeds: events the backend pushes

`Bridge` has a second method, `listen(feed, on)`, which hears each event the backend pushes on a named feed until the
function it returns is called, so a machine can follow "the data changed" without polling and without reaching past the
bridge.

- `localBridge(handlers, feeds)` makes a feed in the page; `connect()` takes `feeds` too.
- `webBridge(url)` opens a feed as `GET <url>/<feed>`, a stream of server-sent events, one JSON event each.
- `tauriBridge()` hears a feed as the Tauri event of the same name, which the shell emits.
- The bridge's contract over HTTP moved into `platform/bridge-handler.ts`, a request handler on the web's own `Request`,
  `Response` and streams that imports nothing, so that a backend on Node or Bun mounts it too. It takes `feeds` and an
  `otherwise` handler for every other request; `platform/server.ts` keeps `bridgeHandler` with its `static` folder on
  top of it. `adopt --server` copies both, to `server/bridge-server.ts` and `server/bridge-handler.ts`.

### Responsive design: rules 17 to 25 and nine checks

The stance has a complete set of responsive rules, each with a check, run in one testing matrix (`checks/matrix.ts`: six
widths from 320 to 1920 CSS px, a mouse and a finger, light and dark, text at 100% and 200%). New checks: `reflow`,
`fluid`, `type-scale`, `input-modes`, `viewport`, `nav`, `media`, `budget` and `preferences`, each also a Naima check
(`ui-reflow` and so on). The browser checks now open every width of the matrix and not only a desktop and a phone, and
`check.budget` in `stance-ui.json` sets a project's own performance budget. A project adopted earlier meets the new
checks on its next run: see [Responsive design](README.md#responsive-design).

The widget set, the gallery, the demo and the calculator hold to the new rules. A control is 44 CSS px high (the token
`size.control` is 2.75rem) for every pointer, the keycaps, the drag handles and the buttons keep a transparent border
for forced colours, a menu, a dialog, a button and a drag row stay inside a 320 px window at 200% text, and each mood
board has a `light-more` and a `dark-more` theme (colour tokens at 7:1 for text) that the token build writes under
`prefers-contrast: more`. The contrast check holds those themes to 7:1 and 4.5:1. Fixes to three checks: the keyboard
probe skips a field behind a modal dialog, the text-over-text probe skips popups placed by their anchor, and the type
probe no longer reads a font size in the middle of a transition.

### The platform port is now the platform bridge

The interface through which the app's machines reach whatever lies outside the page was called a port, after the
ports-and-adapters pattern, and read as a network port. It is now called a bridge everywhere in the stance.

- `src/lib/platform/port.ts` is now `src/lib/platform/bridge.ts`: `Port` is `Bridge`, `PortError` is `BridgeError`,
  `localPort`, `webPort` and `tauriPort` are `localBridge`, `webBridge` and `tauriBridge`. `connect()` keeps its name.
- `platform/server.ts`: `portHandler` and `servePort` are `bridgeHandler` and `serveBridge`, `PortServerOptions` is
  `BridgeServerOptions`, and the commands' default prefix is `/bridge/` instead of `/port/`.
- The Tauri shell's commands moved from `src/port.rs` to `src/bridge.rs`; the commands keep their names. The shell's
  ready line is now `bridge: <command> -> ...`.
- `adopt` copies `bridge.ts` (with `port.ts`) to `<to>/platform/`, and the server, with `--server`, to
  `server/bridge-server.ts`. A project adopted earlier keeps its `src-tauri/src/port.rs` and `server/port-server.ts`,
  which adopt names as no longer in the stance.
- The network sense of port is unchanged: a listening port number is still `port`.

Deprecated, for one release, then removed: `port.ts` remains and re-exports `bridge.ts` together with the old names
`Port`, `PortError`, `localPort`, `webPort` and `tauriPort`; `platform/server.ts` still exports `portHandler`,
`servePort` and `PortServerOptions`, and, when no prefix is given, answers at `/port/` as well as at `/bridge/`. The
platforms check accepts a shell's old `port: <command>` ready line too.

### A machine's port is now its outputs

The object passed to a machine to carry out its output actions was called its port, a name the platform bridge also used
to have. It is now called the machine's outputs, matching the inputs and outputs of the models.

- `src/lib/theme/theme.svelte.ts`: `ThemePort` is `ThemeOutputs`; `documentTheme()` returns `ThemeOutputs`.
- `src/lib/auth/auth.svelte.ts`: `AuthPort` is `AuthOutputs`; `new Auth(outputs)`.
- A machine generated by naima-codegen exports `<Name>Outputs`: the calculator's `ControlPort` is `ControlOutputs`, and
  its generated module is regenerated with naima-codegen's outputs rename.
- The machines written by hand in the shape naima-codegen emits follow: the scaffold's `CounterOutputs`, the demo's
  `TasksOutputs`, the calculator's `HostOutputs`. A project scaffolded earlier keeps its own copy, which nothing
  renames.
- README and rules say outputs where they said a machine's port.

Deprecated, for one release, then removed: `ThemePort` and `AuthPort` remain as aliases of `ThemeOutputs` and
`AuthOutputs`, and a generated module still exports `<Name>Port` as an alias of `<Name>Outputs`.
