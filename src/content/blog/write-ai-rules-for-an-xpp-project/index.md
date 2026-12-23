---
title: "When AI Doesn't Know Your X++ Project: Writing a Rules File for Finance & Operations"
subtitle: "One text file that gives your AI assistant the conventions a new developer would learn in their first month."
description: "Write a rules file for AI assistants in a Dynamics 365 Finance & Operations project, with Chain of Command, naming, data access and build rules to copy."
date: 2026-12-22
topics: [prompt-engineering, fo, rules]
---

You ask an AI assistant to add a check to a sales order. The code comes back in seconds, and it reads well. Then you look closer. The extension class has no prefix, the message is typed straight into the code, and a field name does not exist. A new developer on your team would have asked about these. The assistant did not ask, because nothing told it that your project has rules.

This article shows how to write those rules in one file that the assistant reads before it writes any X++.

## What you may already have

**Option A: The best practice checker.** Keep using it. It runs with the compiler, and you can [write your own rules for it in C#](https://learn.microsoft.com/en-us/dynamics365/fin-ops-core/dev-itpro/dev-tools/author-best-practice-rules). It works after the code is written, and it cannot know which of two correct designs your team prefers.

**Option B: A metadata server.** Tools such as the community project [d365fo-mcp-server](https://github.com/dynamics365ninja/d365fo-mcp-server), which is not a Microsoft product, let an assistant look up real tables, fields and methods. That solves the invented names. It does not tell the assistant how your team works.

## Option C: A rules file

A rules file covers what the other two leave out, which is your decisions. The one below follows Microsoft's extensibility guidelines and the habits I have written about in my [F&O articles at Stoneridge Software](https://stoneridgesoftware.com/author/deovandskis/).

### Step 1: Put the file where your tool reads it

GitHub Copilot reads `.github/copilot-instructions.md`. Claude Code reads `CLAUDE.md`. Several other tools read `AGENTS.md`. If your team uses more than one, keep the rules in one file and have the others point to it.

### Step 2: Copy these rules and change the names

Replace `WDS`, `WDSCore` and the version with your own.

```markdown
# X++ rules for this project

## Where this code runs
- Dynamics 365 Finance & Operations, version 10.0.50. Write for that version.
- Dynamics AX code is not a reference. If your only example is from
  AX 2012 or older, say so and don't copy it.
- Our model is `WDSCore` and our prefix is `WDS`. Never change an object
  in a Microsoft or partner model.

## Look it up, don't guess
- Before you use a table, field, method, enum or label, find it in the
  source in this workspace. If you can't find it, stop and tell me which
  name you could not confirm.
- Copy a method's signature from its source, not from memory.

## Extending
- Use Chain of Command first. Use an event handler when the method can't be
  wrapped, and say why in a comment.
- Name an extension class after what it extends, then the prefix, then
  `_Extension`: `SalesTableWDS_Extension`.
- Every wrapper calls `next` in the first level of the method: not inside
  an `if` or a loop, and not after a `return`.
- Don't repeat a parameter's default value in a wrapper.
- New methods and fields on a standard object start with the prefix.

## Data
- Select the fields you need by name.
- Update many records with `update_recordset` when they all get the same
  change. Tell me if the table overrides `update()`.
- Every `forupdate` sits inside `ttsbegin` and `ttscommit`.
- Ask me before you use `doInsert`, `doUpdate` or `doDelete`, or go around
  a security policy.

## Messages and style
- Text a user can see comes from a label.
- Use `info`, `warning`, `error` or `checkFailed`, not `infolog.add`.
- Check for errors first, then do the work.
- Don't suppress a best practice rule without a written reason.

## Done means
- The whole model builds, not only the project, with no new warnings.
- You told me what you did not compile or test.
```

### Step 3: Know why each rule is there

An assistant follows a rule better when you can defend it, and so does a team. These come from Microsoft:

- Extensions are [the only way to customize](https://learn.microsoft.com/en-us/dynamics365/fin-ops-core/dev-itpro/extensibility/extensibility-home-page) these products. Overlayering is not supported.
- The [Chain of Command rules](https://learn.microsoft.com/en-us/dynamics365/fin-ops-core/dev-itpro/extensibility/method-wrapping-coc) say that a wrapper must always call `next`, unless the method is marked as replaceable, and where that call may sit.
- The [naming guidelines](https://learn.microsoft.com/en-us/dynamics365/fin-ops-core/dev-itpro/extensibility/naming-guidelines-extensions) ask for a prefix in every element name, so two solutions never use the same one.

These come from day to day work, and I have written about each one:

- [Chain of Command before an event handler](https://stoneridgesoftware.com/chain-of-command-vs-posthandlerfor-in-d365-finance-operations-ssrs-reports/), because a post event handler is more fragile.
- [A full model build](https://stoneridgesoftware.com/troubleshooting-data-entity-errors-d365-finance-operations/), because it clears data entity errors that a project build leaves behind.
- [Caution with direct updates](https://stoneridgesoftware.com/datafixes-in-d365-finance-and-supply-chain-management-common-solutions/), because `doUpdate` skips the logic in the table's `update` method.
- [Working with a security policy instead of disabling it](https://stoneridgesoftware.com/bypassing-xds-safely-in-d365-finance-operations-using-runas-for-cross-context-data-access/), because one class can get the access it needs while the policy stays on for everyone.

### Step 4: See what the rules should produce

Ask for something small and compare. This is what a request to "require the customer requisition on a sales order" should look like under these rules:

```xpp
[ExtensionOf(tableStr(SalesTable))]
final class SalesTableWDS_Extension
{
    public boolean validateWrite()
    {
        boolean ret = next validateWrite();

        if (ret && !this.PurchOrderFormNum)
        {
            ret = checkFailed("@WDSCore:MissingCustomerRequisition");
        }

        return ret;
    }
}
```

The class name has the prefix, `next` comes first and outside the `if`, and the message is a label. If the answer you get misses one of those, make that rule shorter or more specific, and ask again.

### Step 5: Let the build have the last word

Rules lower the number of mistakes, and they do not remove them. Have the assistant run the build and Microsoft's best practice tool, and read the output, before it tells you that it is done:

```text
xppbp.exe -module:WDSCore -all
```

Your environment may need more options, such as the path to your metadata.

## What this does not do

A rules file is text, and an assistant can still ignore a line. It also does not give the assistant access to your metadata, so the "look it up" rules only work when the source is in its workspace or it has a tool to search it. The X++ above has not been compiled, so treat it as an example of the shape and not as finished code.

## Further enhancements

- **Point at one good example.** Name a class in your model that is written the way you like, and tell the assistant to follow it.
- **Turn repeat mistakes into checks.** When you correct the same thing twice, write a best practice rule for it.
- **Date the version line.** Update it with each release, because the compiler changes too.

## Final Thoughts

None of these rules are new. Your senior developers already follow them, and most of them live in code reviews and memory. Writing them down helps the AI assistant first, and it helps the next person who joins the team just as much.

If you want help writing the rules for your own Finance & Operations project, [get in touch](https://www.wizarddeosolutions.com/).
