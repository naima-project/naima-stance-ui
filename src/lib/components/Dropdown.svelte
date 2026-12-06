<!-- A menu button: a Button that opens a list of choices. Whether the list is open is this component's own
     state, the kind of state the stance lets a component keep; what a choice does is the caller's, through
     `onselect`. Escape and a click outside close it; the arrow keys move between the choices. -->
<script lang="ts">
  import Button from "./Button.svelte";
  import { dismiss } from "../popover.ts";
  import { anchor } from "../anchor.ts";
  import "../anchor.css";

  interface Choice {
    value: string;
    label: string;
    disabled?: boolean;
    /** Quiet text at the end of the row: a shortcut, a count. */
    hint?: string;
    /** A heading before this choice, naming the group it starts. */
    group?: string;
    /** A line before this choice, to separate the ones after it. */
    rule?: boolean;
  }

  interface Props {
    label: string;
    choices: readonly Choice[];
    onselect: (value: string) => void;
    variant?: "primary" | "secondary" | "ghost";
    /** The edge of the button the list lines up with: "end" for a button at the end of a row. */
    align?: "start" | "end";
    /** Where the list opens: under the button, or above it for a button at the bottom of the window. */
    side?: "below" | "above";
    /** "compact" draws the button and the rows shorter under a fine pointer; a finger always gets the touch size. */
    density?: "comfortable" | "compact";
  }

  let { label, choices, onselect, variant = "secondary", align = "start", side = "below", density = "comfortable" }: Props = $props();
  const id = $props.id();

  let open = $state(false);
  let root: HTMLElement | undefined = $state();
  let menu: HTMLElement | undefined = $state();

  const items = () => [...(menu?.querySelectorAll<HTMLElement>("[role='menuitem']:not([aria-disabled='true'])") ?? [])];

  async function toggle() {
    open = !open;
    if (open) {
      await Promise.resolve();
      items()[0]?.focus();
    }
  }

  function choose(choice: Choice) {
    if (choice.disabled) return;
    open = false;
    onselect(choice.value);
    root?.querySelector<HTMLElement>("button")?.focus();
  }

  function onkeydown(event: KeyboardEvent) {
    if (!open) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const list = items();
      const at = list.indexOf(document.activeElement as HTMLElement);
      const next = (at + (event.key === "ArrowDown" ? 1 : -1) + list.length) % list.length;
      list[next]?.focus();
      event.preventDefault();
    }
  }
</script>

<div class="dropdown" bind:this={root} {onkeydown} role="presentation" use:dismiss={{ open, close: () => (open = false), trigger: () => root?.querySelector<HTMLElement>("button") }}>
  <Button {variant} {density} aria-haspopup="menu" aria-expanded={open} aria-controls="{id}-menu" onclick={toggle}>
    {label}
    <span class="caret" aria-hidden="true">▾</span>
  </Button>
  {#if open}
    <ul class="menu" class:end={align === "end"} class:above={side === "above"} class:compact={density === "compact"} id="{id}-menu" role="menu" bind:this={menu} use:anchor={{ to: root, align, side }}>
      {#each choices as choice (choice.value)}
        {#if choice.rule}<li class="rule" role="separator"></li>{/if}
        {#if choice.group}<li class="group" role="presentation">{choice.group}</li>{/if}
        <li
          role="menuitem"
          tabindex="-1"
          aria-disabled={choice.disabled || undefined}
          onclick={() => choose(choice)}
          onkeydown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), choose(choice))}
        >
          <span class="text">{choice.label}</span>
          {#if choice.hint}<span class="hint">{choice.hint}</span>{/if}
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .dropdown {
    position: relative;
    display: inline-block;
  }
  .caret {
    font-size: var(--font-size-sm);
  }
  .menu {
    position: absolute;
    z-index: 1;
    inset-inline-start: 0;
    margin: var(--space-xs) 0 0;
    padding: var(--space-xs);
    min-width: min(var(--size-dropdown-width), calc(100dvw - var(--space-md) - var(--space-md)));
    max-inline-size: calc(100dvw - var(--space-md) - var(--space-md));
    overflow-wrap: anywhere;
    list-style: none;
    border: var(--border-width-thin) solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface-raised);
    box-shadow: var(--shadow-overlay);
  }
  .above {
    bottom: 100%;
    margin: 0 0 var(--space-xs);
  }
  .end {
    inset-inline-start: auto;
    inset-inline-end: 0;
  }
  [role="menuitem"] {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-md);
    padding: var(--space-sm) var(--space-md);
    border-radius: var(--radius-sm);
    color: var(--color-text);
    font-size: var(--font-size-md);
    cursor: pointer;
  }
  .hint {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }
  .group {
    padding: var(--space-sm) var(--space-md) var(--space-xs);
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }
  .rule {
    margin: var(--space-xs) var(--space-md);
    border-block-start: var(--border-width-thin) solid var(--color-border);
  }
  [role="menuitem"]:hover {
    background: var(--color-surface-sunken);
  }
  [role="menuitem"]:focus-visible {
    outline: var(--border-width-focus) solid var(--color-focus);
    outline-offset: calc(-1 * var(--border-width-focus));
    background: var(--color-surface-sunken);
  }
  [aria-disabled="true"] {
    color: var(--color-text-muted);
    cursor: not-allowed;
  }
  /* Rows for a fine pointer in a dense list; a finger gets the touch size below. */
  @media (pointer: fine) {
    .compact [role="menuitem"] {
      padding: var(--space-xs) var(--space-md);
      min-block-size: var(--size-compact);
    }
  }
  /* Under a finger an item is a whole control. */
  @media (pointer: coarse) {
    [role="menuitem"] {
      min-block-size: var(--size-control);
    }
  }
</style>
