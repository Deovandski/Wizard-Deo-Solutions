---
title: "When Every Site Feels the Same: Moving Our Public Site from Squarespace to GitHub Pages"
subtitle: "Keep the back office, own the front door."
description: "How we moved a company website from Squarespace to GitHub Pages, kept invoices and payments on Squarespace, and fixed the three things that broke on the way."
date: 2026-12-23
topics: [vibe-coding]
---

You open your company's website next to three others in your industry. A big headline, a picture on the right, a list that folds open, a contact form. Swap the logos, and nobody would notice. Your website isn't bad. It's just forgettable.

This article shows how we moved the public side of our website from Squarespace to GitHub Pages, why invoices and payments stayed on Squarespace, and what broke during the move.

## Why I left, and who shouldn't

Squarespace's website builder feels archaic to me, and it runs on rails. You pick from what it offers, in the places where it lets you put it. I build software for a living, so I know how green the grass is on the other side, and that makes the rails hard to live with.

If you have no idea how to code, those same rails are the reason to choose it. It's the safe option: you get a decent page, and it's hard to break. The price is a website that is bland and easy to forget.

This was our home page on Squarespace:

![The old Wizard Deo Solutions home page on Squarespace: a headline on the left, a small round logo on the right, and a list that folds open, on a black background](./squarespace-home-page.png)

And this is the same company, with the same headline, after the move:

![The new Wizard Deo Solutions home page: a large wizard cat in the center of a circuit map, with six parts of the site wired to it](./new-home-page.webp)

A company that sells custom software shouldn't have a website that looks like everybody else's.

## The options

**Option A: Stay, and fight the template.** You can add your own code to a Squarespace page. Nothing has to move, but you are still working around the builder.

**Option B: Leave completely.** You own everything, including the parts that handle card payments and customer accounts. You also have to protect them, every day.

**Option C: Split it.** The public pages move to a place where you control every pixel. Invoices, payments, client accounts and the contact form stay where they already work.

We chose Option C. I could have built invoicing myself, but being able to build something doesn't make it a good idea. [Our Tech Specs page](../../tech-specs/) explains the reasons, with flowcharts.

The split also fits the host. [GitHub's rules](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) say that GitHub Pages isn't for running an online store, and that you shouldn't send passwords or card numbers through it. The rule on business use is broad, so read it before you choose GitHub Pages for your own company.

## Making the move

### Step 1: Copy first, redesign second

The first version of the new website was a plain copy: the same words in the same places, in an [Astro](https://astro.build/) project. That gave us something to compare with the old page. The circuit map, the minigames, the blog and the 14 translations came after that.

I decided what to build, and Claude did the grunt work of writing the code. [The whole project is public](https://github.com/Deovandski/Wizard-Deo-Solutions).

### Step 2: List everything that uses your domain

Your domain is more than a website. Before you change anything, write down each thing that depends on it:

- **Email.** This is the one that hurts most if you break it.
- **The contact form.** If your button points to a form at your main address, it will point at your new website after the move, where there is no form.
- **Links that you never see,** such as the payment link in an invoice email. This is the one that caught us.

### Step 3: Find out where your DNS really is

DNS is the list that tells the internet where your website and your email are. The company that sold you the domain isn't always the one that keeps that list.

We bought our domain through Squarespace, and its settings page shows a complete list of DNS records. That list was not in use. Our domain uses Microsoft's nameservers, because our email is on Microsoft 365, so a change in Squarespace would have done nothing. Look for a note about custom nameservers, or ask from a terminal:

```text
nslookup -type=ns example.com
```

The answer names the company where you have to make the change.

### Step 4: Switch in one sitting

This is the order that I recommend:

1. **Verify your domain** in [your GitHub profile's settings](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages). It stops other GitHub users from publishing a site on it. Keep the TXT record that it gives you for good.
2. **Enter your domain** in the repository, under **Settings**, **Pages**, **Custom domain**. [GitHub says](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) to do this before you touch the DNS.
3. **Publish the version of your website that is built for the new address.** The next section shows what happens if you wait.
4. **Change the website records,** and only those. The new values are below.
5. **Turn on Enforce HTTPS** when GitHub offers it. GitHub says that this can take up to 24 hours. Our certificate was ready in less than one.

```text
Type    Name   New value
CNAME   www    your-account.github.io
A       @      185.199.108.153
A       @      185.199.109.153
A       @      185.199.110.153
A       @      185.199.111.153
```

Write down the old values first, because they are your way back. **Leave the email records alone:** MX, TXT, and anything named `autodiscover`. Nothing about a website move needs them to change.

## What broke

### The website loaded without its styling

Before the move, the website lived at `deovandski.github.io/Wizard-Deo-Solutions/`, so every page asked for its files under `/Wizard-Deo-Solutions/`. On our own domain, that folder doesn't exist. Visitors got the text, and every stylesheet and picture answered with a 404.

The fix was ready, but we changed the DNS before we merged it, and the site was unstyled for about 40 minutes. In Astro, it comes down to two settings:

```diff
- site: 'https://deovandski.github.io',
- base: '/Wizard-Deo-Solutions',
+ site: 'https://www.wizarddeosolutions.com',
+ base: '',
```

Then look for links that were typed by hand. Build the site and search the result for the old folder:

```text
grep -rlE '(href|src)="/Wizard-Deo-Solutions/' dist
```

No output means that nothing is left. Use the name of your own repository and your own build folder.

### GitHub said that the DNS was wrong

Right after the change, GitHub's settings page showed `InvalidCNAMEError`. The records were correct. DNS answers are remembered for a while, and GitHub was most likely still seeing the old one. The error cleared within the hour, without another change to the records. Check them once, and then wait before you "fix" something that isn't broken.

### Invoice links opened a 404

This is the one to remember. I opened the payment link of an invoice and got a 404 from my own new website.

Squarespace had built the payment link from the site's **primary domain**, which was still `www.wizarddeosolutions.com`. That address now belonged to GitHub Pages, which knows nothing about invoices.

The obvious fix is to make the built-in `squarespace.com` address the primary one. [Squarespace doesn't allow that](https://support.squarespace.com/hc/en-us/articles/205812368-Setting-a-primary-domain): only a custom domain can be primary. So we gave the back office an address of its own, `billing.wizarddeosolutions.com`:

1. In Squarespace, open the **Domains** panel, choose **Use a Domain I Own** and enter the subdomain.
2. Add the two CNAME records that it shows you, wherever your DNS is. One is for `billing`, and the other proves that the domain is yours. [Keep both](https://support.squarespace.com/hc/en-us/articles/206542017-Connecting-a-third-party-subdomain-to-your-Squarespace-site).
3. Set the subdomain as the primary domain, without the `www` prefix.
4. Send yourself a new invoice, and press the button.

The new link opened on the billing address. For a short while, some connections still gave a security warning, because the new certificate had not reached all of Squarespace's servers.

**This is what worked for us, not a promise.** Squarespace's help page says that some subdomains of a domain bought from Squarespace can't be primary. Ours was accepted, probably because our DNS is at Microsoft. If yours is refused, a subdomain of a domain that you bought somewhere else is the documented way.

Invoices that you sent before the change may still carry the old link. Look for unpaid ones, and send those clients a new link.

## The checklist

**Before the move**

- The new website has everything that the old one had.
- You know which company keeps your DNS.
- The old DNS values are written down.
- The back office has its own subdomain, and it is the primary domain in Squarespace.
- The contact form button points to that subdomain.
- A test invoice opens on that subdomain.

**On the day**

- The domain is verified and entered on GitHub.
- The website is built for its new address.
- Only the website's records have changed.

**After the move**

- The address works with and without `www`, over HTTPS.
- A blog post, a picture and an old link open.
- A form message arrives.
- An email arrives, and another one leaves.
- A new test invoice opens, and old unpaid ones have a new link.

We set up the subdomain after the move. Do it before, and your clients never see the 404.

## What this does not do

- **It doesn't save you the subscription.** The back office still needs a Squarespace plan.
- **It doesn't let you forget the registration.** If you bought the domain through Squarespace, keep it registered and renewing there. Closing the website is one thing, but losing the domain takes your email with it.
- **It doesn't give you one look.** The form and the invoices look different from the new website, because they are on another one.
- **It doesn't make you compliant by itself.** Using a payment service keeps card numbers out of your hands. You still have your own duties as a business that takes cards.

## Further enhancements

- Let a script open every page after each deploy, and [rehearse a deploy](../rehearse-a-deploy-before-visitors-see-it/) before visitors see it.
- [Set a page weight budget](../set-a-page-weight-budget/), so that the freedom to add anything doesn't make the website slow.

## Final Thoughts

We didn't leave Squarespace because it's a bad product. It still sends our invoices, and it's the right tool for that job. We left the part that made us look like everyone else.

Rent the parts that have to be safe, and own the part that people remember. If your website could belong to any of your competitors, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you build one that couldn't.
