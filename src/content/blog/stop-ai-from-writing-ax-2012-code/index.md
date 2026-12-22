---
title: "When AI Writes AX 2012 Code: Getting Modern X++ for Finance & Operations"
subtitle: "Why X++ is harder for AI than Astro or PHP, and how to give it the context it is missing."
description: "Why AI assistants write outdated X++ for Dynamics 365 Finance & Operations, what the leftovers look like, and a PowerShell check that finds them."
date: 2026-12-22
topics: [fo, ai]
---

You ask an AI assistant for a small X++ method. It answers with confidence, and the code looks familiar. It looks familiar because you wrote code like that ten years ago, in AX 2012. Some of it no longer compiles, and some of it compiles and should not be there.

This article explains where that old code comes from, shows three common forms of it with the corrected version, and builds a small check that finds the leftovers.

## Why X++ is harder than Astro or PHP

In my experience, AI has a much easier time with Astro, and even with PHP, than with X++. The reason is mostly a lack of context, and it has two parts.

**There is little X++ to learn from.** On December 22, 2026, GitHub listed about 6.6 million public PHP repositories and 354,000 for Astro. X++ is not on [GitHub's list of languages](https://github.com/github-linguist/linguist/blob/main/lib/linguist/languages.yml), so there is no count for it. The topic `d365fo` had 95 repositories. A [survey of 111 papers](https://arxiv.org/abs/2410.03981) on AI and less common languages describes the same gap: models score higher on languages like Python and Java than on languages with less public code.

**Much of what exists is old.** X++ has more than twenty years of Axapta and Dynamics AX behind it. Microsoft's own [X++ coding standards](https://learn.microsoft.com/en-us/previous-versions/dynamicsax-2012/developer/x-coding-standards) page was written for AX 2012 and was last updated in 2015. The language kept its look while the rules around it changed, so old code and new code are hard to tell apart.

Old context makes this worse. A [study of deprecated Python code](https://arxiv.org/abs/2406.09834) gave seven models the start of a function to complete. When the surrounding code was up to date, 9% to 18% of the usable answers called an outdated function. When the surrounding code was already outdated, 70% to 90% did. That study is about Python and not X++, but the lesson carries over: what you put in front of the assistant decides which decade it writes in.

## What the leftovers look like

These examples come from published articles and documentation, not from a customer's project. None of the X++ below has been compiled.

### 1. Code that chooses a tier

AX 2012 ran code on a client or on a server, and a method could say which. That choice is gone, and for years the compiler ignored the keywords. As [Parag Chapre explains](https://www.paragchapre.com/xpp-client-server-keywords-removal/), they became warnings in version 10.0.48 and are errors in 10.0.50.

```xpp
// AX 2012
server public static void recalculate(CustAccount _custAccount)

// Now
public static void recalculate(CustAccount _custAccount)
```

### 2. Changing the standard method

In AX 2012 you opened Microsoft's method and edited it. Assistants still suggest that, as the author of [a Copilot add-on for X++](https://github.com/nazmolla/XppAiCopilotCompanion) reports. The other version of this mistake looks modern, but it leaves out the call to `next`, so the standard logic never runs.

```xpp
// Looks like an extension, but replaces the standard check
public boolean validateWrite()
{
    return this.PurchOrderFormNum != '';
}

// Keeps the standard check and adds to it
public boolean validateWrite()
{
    boolean ret = next validateWrite();

    if (ret && !this.PurchOrderFormNum)
    {
        ret = checkFailed("@WDSCore:MissingCustomerRequisition");
    }

    return ret;
}
```

Microsoft's [Chain of Command page](https://learn.microsoft.com/en-us/dynamics365/fin-ops-core/dev-itpro/extensibility/method-wrapping-coc) says that a wrapper must always call `next`, except when the method is marked as replaceable.

### 3. Names that sound right

When a model has never seen your metadata, it guesses. An [article on AXM365](https://axm365.com/claude-code-wont-take-your-job-an-fo-developer-using-claude-code-might/) shows two good examples: a `CreditLimit` field that is really called `CreditMax`, and a `findByAccount` method that does not exist.

```xpp
// Invented
custTable = CustTable::findByAccount(_custAccount);
limit = custTable.CreditLimit;

// Real
custTable = CustTable::find(_custAccount);
limit = custTable.CreditMax;
```

## The usual fixes

**Option A: Ask for "modern X++" in the prompt.** It costs nothing and it helps a little. The model still has to know which of its examples are modern.

**Option B: Give it your metadata.** A community tool such as [d365fo-mcp-server](https://github.com/dynamics365ninja/d365fo-mcp-server) lets the assistant search real tables, fields and methods. This is the best answer to the third problem. It does less for the first two.

## Option C: Better context, then a check

### Step 1: Tell it which X++ you mean

Name the version, and say that AX code is not a reference. I cover this in [writing a rules file for an X++ project](../write-ai-rules-for-an-xpp-project/), with rules you can copy.

### Step 2: Watch what it reads

Keep old AX exports out of the folder the assistant works in. Then point it at one class in your model that is written the way you want. A good example close by is worth more than a long explanation.

If you are upgrading AX code, the old code has to be there. Work in small groups of objects and compile after each one, which is what Fatih Demirci recommends after [an AI-assisted upgrade from AX 2009](https://www.fatihdemirci.net/index.php/2026/10/30/from-xpo-to-xml-ai-assisted-x-code-upgrade-from-ax-2009-to-dynamics-365-erp).

### Step 3: Look for leftovers

X++ classes are stored as XML files, so a script can read them without Visual Studio. This one looks for the tier keywords, for extension methods that neither call `next` nor carry your prefix, and for `infolog.add`, which the AX 2012 standards already advised against. Save it as `Find-OldXpp.ps1`:

```powershell
param(
    [Parameter(Mandatory)] [string] $Path,   # the model's source folder
    [Parameter(Mandatory)] [string] $Prefix  # your solution's prefix
)

$found = 0
function Report($file, $method, $text) {
    $script:found++
    "{0} > {1}: {2}" -f $file.BaseName, $method, $text
}

foreach ($file in Get-ChildItem $Path -Recurse -Filter *.xml | Where-Object { $_.Directory.Name -eq 'AxClass' }) {
    $source = ([xml](Get-Content $file.FullName -Raw)).AxClass.SourceCode
    $isExtension = "$($source.Declaration.InnerText)" -match '\[\s*ExtensionOf\s*\('

    foreach ($method in $source.Methods.Method) {
        $code = "$($method.Source.InnerText)" -replace '(?s)/\*.*?\*/' -replace '//[^\r\n]*'
        $signature = ($code -split '\{')[0]

        if ($signature -match '\b(client|server)\s+[\w\s]*\w+\s*\(') {
            Report $file $method.Name "'$($Matches[1])' is an AX modifier. Delete it."
        }
        if ($code -match '\binfolog\s*\.\s*add\s*\(') {
            Report $file $method.Name 'Use info, warning, error or checkFailed instead of infolog.add.'
        }
        if ($isExtension -and $method.Name -notlike "$Prefix*" -and $code -notmatch '\bnext\s+\w+\s*\(') {
            Report $file $method.Name "No call to next, and no '$Prefix' prefix. A wrapper needs one, a new method needs the other."
        }
    }
}

"$found to fix"
if ($found) { exit 1 }
```

Run it on your model's folder:

```powershell
.\Find-OldXpp.ps1 -Path .\Metadata\WDSCore -Prefix WDS
```

On a test model with four mistakes in it, it prints:

```text
SalesTableTypeWDS_Extension > validateWrite: No call to next, and no 'WDS' prefix. A wrapper needs one, a new method needs the other.
SalesTableTypeWDS_Extension > checkReference: Use info, warning, error or checkFailed instead of infolog.add.
SalesTableTypeWDS_Extension > checkReference: No call to next, and no 'WDS' prefix. A wrapper needs one, a new method needs the other.
WDSBalanceHelper > recalculate: 'server' is an AX modifier. Delete it.
4 to fix
```

It ends with an error code when it finds something, so a build pipeline can stop on it.

### Step 4: Build the whole model

The script reads text and does not understand X++. The compiler does. Build the full model, run the best practice check, and give the errors back to the assistant with the real names in them.

## What this does not do

The script was tested on sample files with PowerShell 7 and not on a full model. It only looks at classes, and it will flag a method that is marked as replaceable, where leaving out `next` is allowed. It cannot find code that is valid and still wrong for your business.

## Further enhancements

- **Read the compiler's warnings.** Microsoft marks old methods as obsolete, and [may remove them after 12 months](https://learn.microsoft.com/en-us/dynamics365/fin-ops-core/dev-itpro/migration-upgrade/deprecation-deletion-apis). A warning today is often next year's error.
- **Add your own patterns.** Each check is one `if`. Add the ones your code reviews keep repeating.
- **Search forms and tables too.** They keep their methods in the same kind of XML, under other element names.

## Final Thoughts

AI is not bad at X++ because the language is difficult. It has seen little of it, and much of what it has seen was written for a product that no longer exists. You have what it is missing: your metadata, your version and your own recent code. Put those in front of it, and check what comes back.

If you want a second pair of eyes on AI-written X++, [get in touch](https://www.wizarddeosolutions.com/).
