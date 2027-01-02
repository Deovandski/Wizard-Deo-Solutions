---
title: "When Two Tools Sound Like Rivals: Choosing Between Terraform and Astro"
subtitle: "One builds the shop. The other builds what's in the window."
description: "Terraform vs. Astro: one sets up servers, domains and settings, the other builds the website. See which one you need, and a small example of both together."
date: 2026-12-25
topics: [websites]
---

You are planning a website, and two names keep coming up. One article says that you should set it up with Terraform. Another says to use Astro. Both say "as code", both run in a terminal, and both promise that you will never click through a settings page again. It looks like you have to pick one.

You don't. This article explains what each one does, which one your project needs, and what it looks like when they work together.

## The short answer

**Astro makes the website. Terraform makes the place where the website lives.**

[Astro](https://docs.astro.build/en/concepts/why-astro) is a web framework for websites with a lot to read: company sites, blogs, documentation, shops. You write pages and text, and it turns them into the files that a visitor's browser opens.

[Terraform](https://developer.hashicorp.com/terraform/intro) is a tool for infrastructure: servers, databases, domain names, storage, access rights. You write down what should exist, and it talks to your cloud provider to make it so.

| Astro | Terraform |
|---|---|
| You describe pages, layouts and content. | You describe servers, domains, settings and access. |
| You get a folder of web pages. | You get real things in your cloud accounts. |
| You run it when the content changes. | You run it when the setup changes. |
| After a mistake, a page looks wrong. | After a mistake, a server or a database could be gone. |
| It's for anyone who builds a content website. | It's for teams with several services to keep in order. |
| It's open source, under the MIT license. | Its source is public, under the Business Source License. |

There is one more way to get confused. Astronomer, a company for data pipelines, also has a product called [Astro](https://www.astronomer.io/docs/astro/terraform-provider), and it can be set up with Terraform. If the page you were reading mentions Airflow, it means that one. This article is about the web framework.

## Which one do you need?

**You need only Astro** when you have one website and a host that takes care of the rest, such as GitHub Pages, Netlify or Cloudflare. You turn on hosting once, point your domain at it once, and never think about it again.

**You need only Terraform** when the website already exists, or there is none, and your problem is everything behind it. Nobody remembers who created the database, the test environment is different from the real one, and one person knows how it all fits.

**You need both** when the website is one part of something larger, or when you set up the same thing again and again.

This website is in the first group. It is built with Astro, and it doesn't use Terraform. There is one repository and one domain, and [the settings were changed by hand](../move-from-squarespace-to-github-pages/) in one sitting. Writing that down in Terraform would have taken longer than doing it, and then there would be one more tool to keep up to date. Ten client websites with the same settings would change that answer.

## What each one looks like

Say that a bakery wants a small website on GitHub Pages.

### Step 1: The website, in Astro

The frame that every page shares goes in `src/layouts/Page.astro`:

```astro
---
const { title } = Astro.props;
---
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>{title}</title>
  </head>
  <body>
    <header><a href="/">The Corner Bakery</a></header>
    <main>
      <h1>{title}</h1>
      <slot />
    </main>
  </body>
</html>
```

The home page goes in `src/pages/index.astro`:

```astro
---
import Page from '../layouts/Page.astro';

const menu = [
  { item: 'Sourdough', price: 9 },
  { item: 'Bagel', price: 2.5 },
];
---
<Page title="Today's menu">
  <ul>
    {menu.map(({ item, price }) => <li>{item}: ${price.toFixed(2)}</li>)}
  </ul>
</Page>
```

`npx astro build` turns that into one finished HTML file, with no JavaScript in it. A second page is a second file that uses the same frame.

Nothing in there says where the website will live.

### Step 2: The place, in Terraform

This goes in `main.tf`, in a folder or repository of its own:

```hcl
terraform {
  required_providers {
    github = {
      source  = "integrations/github"
      version = "~> 6.13"
    }
  }
}

provider "github" {
}

resource "github_repository" "site" {
  name        = "bakery-site"
  description = "The bakery's website"
  visibility  = "public"
  auto_init   = true
}

resource "github_repository_pages" "site" {
  repository = github_repository.site.name
  build_type = "workflow"
}
```

It says that there is a repository, and that GitHub Pages is on and takes its files from a GitHub Actions workflow. To let Terraform make changes, you give it a GitHub token in an environment variable called `GITHUB_TOKEN`.

Run `terraform init` once, and then ask what would happen:

```text
$ terraform plan

  # github_repository.site will be created
  # github_repository_pages.site will be created

Plan: 2 to add, 0 to change, 0 to destroy.
```

(The real output lists every setting of both.) Nothing has changed yet. `terraform apply` shows the same plan again and does it after you type `yes`. That last step wasn't run for this article, so what you see here stops at the plan.

Read the last line of the plan every time. "0 to destroy" is the part you want to see. When you change a setting that can't be changed in place, Terraform's answer can be to delete the thing and make a new one, and for a repository or a database that is a very bad day.

And nothing in there says what is on the menu.

### Step 3: The link between them

A workflow in the website's repository builds the pages and hands them to GitHub Pages on every change. Astro's guide has [a finished one to copy](https://docs.astro.build/en/guides/deploy/github). From then on, each tool has its own rhythm: the baker changes a price and Astro runs, and Terraform waits until somebody wants a new domain.

In a test, the page was built and the plan was made exactly as shown. The plan was not applied to a real account.

## What to know before you choose Terraform

- **It keeps a memory.** Terraform writes down what it made in a file called the state. Lose it, and Terraform no longer knows that those things are its own. The state [can hold passwords in plain text](https://developer.hashicorp.com/terraform/language/manage-sensitive-data), so keep it out of Git. Teams store it in a shared, protected place.
- **It only knows what you told it.** If you change something by hand afterwards, the next plan will want to change it back.
- **The license has a limit.** You may use Terraform for your own business. You may not [sell a competing product built on it](https://github.com/hashicorp/terraform/blob/main/LICENSE). [OpenTofu](https://opentofu.org/) is an open source tool that started as a copy of Terraform and reads most of the same files.

## What to know before you choose Astro

- **It is for content first.** For an app where people are logged in and everything moves, such as a dashboard, other frameworks fit better.
- **It needs somebody who can edit files.** There is no page builder. If nobody on your team will touch code or Markdown, a website builder is the safer choice.
- **It has an owner.** Cloudflare [took over the company behind Astro](https://astro.build/blog/joining-cloudflare/) in January 2026. Astro says that it stays open source and keeps running on other hosts.

## Further enhancements

- **Start with what you have.** Terraform can [take over things that already exist](https://developer.hashicorp.com/terraform/language/import), so you don't have to rebuild anything to begin.
- **Ask your AI for the plan, not the apply.** An AI assistant can write both kinds of files. Let it run `terraform plan` as often as it wants, and keep `apply` for a person.
- **Write down the choice.** Two lines on why you use one, the other or both will save the next person this same search. [Choosing a stack on purpose](../choose-a-stack-for-your-ai-on-purpose/) has a template.

## Final Thoughts

If you can say "I want a page that shows this", you are looking for Astro. If you say "I want this to exist, the same way, every time", you are looking for Terraform. Most small companies need the first one today, and will know when they need the second, because they will be setting something up by hand for the third time.

If you aren't sure which of the two your problem is, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can tell you, and will say so when the answer is neither.
