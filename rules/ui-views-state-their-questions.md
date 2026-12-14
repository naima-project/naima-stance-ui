---
name: ui-views-state-their-questions
title: "Every view states the question or questions it answers, at its top and at the top of each of its parts, and shows what answers them"
audience: agents
strength: must
verifiedBy: agent
---

An agent-verified convention: no check holds it, and the agent verifies it by review. A view is a screen, a tab, a card or a panel: anything a person
looks at as one unit. Each view says, in a line of text at its top, the question or questions it answers ("which properties hold of this model?", "what
changed since the last release?"), and so does each part of it that a reader takes as a unit of its own, at the top of that part. What the view or part
shows then answers those questions: its numbers add up to what the questions ask for, and nothing in it has no stated purpose. The line is plain text in the
heading or directly under it, and is marked `data-questions` so that agents and tests find it. Before landing a change that adds or changes a view or one of
its parts, the agent reads each affected view from its top and checks that every view and every part states its questions, that each stated question is
answered by what is shown, and that every number shown is explained by a question, a label or a sum the reader can see. The agent records the review on the
item the change lands with: `naima reviewed ui-views-state-their-questions --item <item> "<what it checked and found>"`.

Do: a card headed "Which properties were checked, and with what result?" over a table of properties and verdicts, with a total that is the table's rows. Don't:
a card of figures (12, 9, 3) with a title that names the subject and no question, so the reader cannot tell whether 9 and 3 are parts of 12 or unrelated.

No check holds it, because it has two halves and only one can be seen by a machine. That a view carries a `data-questions` line is findable, but a check
that only looked for the attribute would pass any text put there to satisfy it, and a view's idea of a unit is a design decision (a heading is not always a
part). Whether what the view shows answers what it asks, and whether numbers add up in the reader's eyes, is a judgment about meaning that no generic check can
make.

## Why

a reader who meets numbers that do not obviously add up, or parts whose purpose is not stated, is lost: they cannot tell what to look at, what to compare, or
whether what they see is complete. Stating the question first tells them what the view is for, and holds the author to showing only what answers it.
