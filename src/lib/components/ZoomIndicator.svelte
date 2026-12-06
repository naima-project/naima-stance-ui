<!-- The zoom level, shown briefly after Cmd + / Cmd - / Cmd 0 and said to screen readers as a status. It takes the level
     and whether to show it; the zoom machine decides both. -->
<script lang="ts">
  interface Props {
    /** 1 is the reader's own text size. */
    level: number;
    showing: boolean;
  }

  let { level, showing }: Props = $props();
</script>

<div class="zoom-indicator" role="status" aria-live="polite">
  {#if showing}<span class="pill">{Math.round(level * 100)}%</span>{/if}
</div>

<style>
  .zoom-indicator {
    position: fixed;
    inset-block-end: var(--space-lg);
    inset-inline: 0;
    display: flex;
    justify-content: center;
    pointer-events: none;
  }
  .pill {
    padding: var(--space-xs) var(--space-md);
    border-radius: var(--radius-md);
    background: var(--color-surface-raised);
    color: var(--color-text);
    border: var(--border-width-thin) solid var(--color-border);
    box-shadow: var(--shadow-overlay);
    font-size: var(--font-size-md);
  }
</style>
