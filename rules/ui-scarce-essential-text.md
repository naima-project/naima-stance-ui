---
name: ui-scarce-essential-text
title: "The interface speaks for itself with scarce, essential text: no heading is a question, headings are short nouns, help sits behind an (i), and a screen at rest shows at most 25 words outside its data"
audience: everyone
strength: must
verifiedBy: agent
---

An agent-verified convention, which a project holds with a browser test of its own. Text in an interface is scarce and
essential: the layout says what a screen is, and the words left are the data and the few labels the data needs.

- No heading is a question. A heading is a short noun of at most three words ("Failing tests", "Plan", "Runs"), or
  nothing when the layout already says what the part is.
- No sentence explains a screen at rest ("Open a model and play the world around it", "Start by taking a step"). It is
  dropped, or put behind an (i) where a person truly needs it, in the same place on every page (the rule on consistent
  help).
- Labels are terse: "open", "3 / 3 passing", never "features open now" or "tests passed their last run, of 3". A date or
  a count does not repeat what the layout already shows.
- The data stays whole: titles, item text, verdicts, counts, formulas, dates.
- Outside the data, a screen at rest shows at most 25 words. The data is marked on the page with the attribute
  `data-data`, so that a test counts only what is not data; numbers are not words.

Before landing a change that adds or changes a screen, the agent reads it at rest and checks the five points above; the
project's browser test, which visits every screen of a fixture project, counts the words outside `data-data` and refuses
a heading that ends in a question mark or runs past three words outside the data. The agent records the review on the
item the change lands with: `naima reviewed ui-scarce-essential-text --item <item> "<what it checked and found>"`.

Do: a card headed "Properties" over the table of properties and verdicts, its total in the table's last row. Don't: a
card headed "Which properties were checked, and with what result?" over the same table, with a line under it explaining
what a verdict is.

## Why

A screen that explains itself in sentences is read once and then skipped, and every word that is not data competes with
the data for the reader's eye. A heading that asks a question is longer than the noun it stands for and makes every part
of the page sound the same. Help that a person truly needs is one click away behind an (i); what the layout already shows
needs no words at all.
