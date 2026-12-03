# Friction

Snags in how owner and agent work: a rule or doc that made the agent guess, re-read or redo work, or a job that is
tedious each time. Written by the agent as they happen, one entry each: what happened, what it cost, and the rule or doc
involved. Problems in the app go to `open-questions.md`, ideas for the code to `codebase-ideas.md`.

At the docs sweep the agent reports the entries as counts by kind, each kind with its proposed fix ("3 of …; I'd …"),
and the owner answers by number. An entry then leaves: its fix goes into the rule or doc it names, into
`starters/AGENT_DOCS_STARTER.md` when the snag is in the starter's setup, or it is dropped as a one-off.

## Entries

- **A web session pushed a commit with no parent.** The noticed-away commit from a claude.ai session was a root commit
  holding the whole tree, force-pushed over the branch, so `phase-6-reports` no longer shared history with `main`; a
  guess, not checked: the session's clone held only the newest commit, and its amend and `--force-with-lease` push made
  the commit parentless. Cost: the next session rebuilt the commit on its parent and force-pushed again. Rule involved:
  "Docs with no code are one commit per session" in `AGENTS.md`, its amend and force-push.
