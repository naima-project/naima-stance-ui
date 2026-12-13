<!-- The Models tab's widgets on one wide page: a study as a mosaic of cards (the machine, what happened, the steps
     possible now, the state, the model's text), the bar of actions above it, and the segmented speed. Sample data only. -->
<script lang="ts">
  import Play from "@lucide/svelte/icons/play";
  import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
  import Text from "../src/lib/components/Text.svelte";
  import Action from "../src/lib/components/study/Action.svelte";
  import Segmented from "../src/lib/components/study/Segmented.svelte";
  import Graph from "../src/lib/components/study/Graph.svelte";
  import Timeline from "../src/lib/components/study/Timeline.svelte";
  import Sequence from "../src/lib/components/study/Sequence.svelte";
  import StateTable from "../src/lib/components/study/StateTable.svelte";
  import Editor from "../src/lib/components/study/Editor.svelte";
  import Mosaic from "../src/lib/components/study/Mosaic.svelte";
  import type { GraphEdge, GraphNode } from "../src/lib/components/study/graph.ts";
  import type { Mosaic as Arrangement } from "../src/lib/components/study/mosaic.ts";

  const nodes: GraphNode[] = [
    { id: "free", label: "free", cls: "current" },
    { id: "held1", label: "held by c1" },
    { id: "held2", label: "held by c2" },
    { id: "bad", label: "both hold", cls: "fail" },
  ];
  const edges: GraphEdge[] = [
    { id: "g1", from: "free", to: "held1", label: "grant(c1)" },
    { id: "r1", from: "held1", to: "free", label: "release(c1)" },
    { id: "g2", from: "free", to: "held2", label: "grant(c2)" },
    { id: "r2", from: "held2", to: "free", label: "release(c2)" },
    { id: "g3", from: "held1", to: "bad", label: "grant(c2)" },
  ];
  // The path explored so far, as the Models tab draws it: the road taken, the roads left faded, the steps ahead dotted.
  const pathNodes: GraphNode[] = [
    { id: "p0", label: "" , cls: "faded" },
    { id: "p1", label: "", cls: "faded" },
    { id: "p2", label: "", cls: "current" },
    { id: "p3", label: "", cls: "faded" },
    { id: "a1", label: "grant(c1)", cls: "ahead" },
    { id: "a2", label: "grant(c2)", cls: "ahead" },
  ];
  const pathEdges: GraphEdge[] = [
    { id: "e0", from: "p0", to: "p1", label: "grant(c1)", cls: "road" },
    { id: "e1", from: "p1", to: "p2", label: "release(c1)", cls: "road" },
    { id: "e2", from: "p1", to: "p3", label: "grant(c2)", cls: "faded" },
    { id: "e3", from: "p2", to: "a1", label: "", cls: "ahead" },
    { id: "e4", from: "p2", to: "a2", label: "", cls: "ahead" },
  ];
  const past = [
    { name: "free", title: "The lock is free" },
    { name: "held by c1", title: "Client 1 holds the lock" },
    { name: "free", title: "The lock is free again" },
    { name: "held by c2", title: "Client 2 holds the lock" },
  ];
  const ahead = [
    { name: "release(c2)", title: "Client 2 gives the lock back", key: "r2" },
    { name: "grant(c1)", title: "Give the lock to client 1", key: "g1" },
  ];
  let position = $state(3);
  let speed = $state("normal");
  const source = `% A lock two clients share.
sort Client = struct c1 | c2;
act grant, release: Client;
proc Lock(free: Bool) = sum c: Client . (free -> grant(c) . Lock(false) + !free -> release(c) . Lock(true));
init Lock(true);
`;
  let text = $state(source);
  const cards = [
    { id: "graph", title: "The machine" },
    { id: "path", title: "The path so far" },
    { id: "happened", title: "What happened" },
    { id: "next", title: "What can happen next" },
    { id: "state", title: "State" },
    { id: "editor", title: "lock.mcrl2" },
  ];
  const initial: Arrangement = {
    root: {
      dir: "row",
      ratio: 0.5,
      a: { dir: "col", ratio: 0.6, a: { card: "graph" }, b: { card: "path" } },
      b: { dir: "col", ratio: 0.3, a: { card: "next" }, b: { dir: "row", ratio: 0.5, a: { card: "happened" }, b: { dir: "col", ratio: 0.5, a: { card: "state" }, b: { card: "editor" } } } },
    },
    closed: [],
    maximised: null,
  };
</script>

<main>
  <div class="bar">
    <Text as="h1" size="lg" strong>Lock</Text>
    <Action label="Run" hint="Run the model one step" icon={Play} variant="primary" onclick={() => {}} />
    <Action label="Start again" icon={RotateCcw} onclick={() => (position = 0)} />
    <Action label="Save" disabled why="Nothing has changed since the last save" />
    <Segmented
      label="Speed"
      options={[{ value: "slow", label: "Slow" }, { value: "normal", label: "Normal" }, { value: "fast", label: "Fast" }]}
      value={speed}
      onchange={(v) => (speed = v)}
    />
  </div>
  <div class="mosaic">
    <Mosaic key="models-wide" {cards} {initial}>
      {#snippet card(id)}
        {#if id === "graph"}
          <Graph label="The lock's states" {nodes} {edges} notation="uml-state-machine" autofit />
        {:else if id === "path"}
          <Graph label="The path explored so far" notation="path" stable nodes={pathNodes} edges={pathEdges} autofit />
        {:else if id === "happened"}
          <Sequence
            label="Two clients ask for the lock"
            lifelines={["c1", "lock", "c2"]}
            messages={[
              { from: "c1", to: "lock", label: "ask" },
              { from: "lock", to: "c1", label: "grant" },
              { from: "c2", to: "lock", label: "ask" },
              { from: "c1", to: "lock", label: "release" },
              { from: "lock", to: "c2", label: "grant" },
            ]}
          />
        {:else if id === "next"}
          <Timeline label="The run so far and the steps possible now" {past} {position} {ahead} onpick={(k) => (position = k)} onfire={() => {}} />
        {:else if id === "state"}
          <StateTable
            label="The lock's state"
            rows={[
              { name: "free", sort: "Bool", value: false, prev: true },
              { name: "holder", sort: "Client", value: "c1" },
              { name: "queue", sort: "List(Client)", value: ["c2"], note: "who waits, oldest first" },
            ]}
          />
        {:else}
          <Editor label="lock.mcrl2" file="lock.mcrl2" {text} onchange={(t) => (text = t)} />
        {/if}
      {/snippet}
    </Mosaic>
  </div>
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    gap: var(--space-md);
    block-size: 100vh;
    padding: var(--space-lg);
    box-sizing: border-box;
    background: var(--color-surface);
    color: var(--color-text);
    font-family: var(--font-family-body);
  }
  .bar {
    display: flex;
    align-items: center;
    gap: var(--space-lg);
  }
  .mosaic {
    flex: 1;
    min-block-size: 0;
    display: flex;
    flex-direction: column;
  }
</style>
