---
title: "When Customer Text Can't Leave the Building: Running an LLM in the Browser"
subtitle: "The model comes to the text, so the text never has to go anywhere."
description: "Run a language model inside the browser with WebLLM and WebGPU, so private text stays on the computer. Includes a small working page and its limits."
date: 2026-12-22
topics: [ai]
---

Your team wants AI to summarize customer notes. The notes hold names, addresses and complaints. Your contract says that they may not be sent to another company, and every AI service you look at is another company.

This article shows how to run the model inside the web browser, on the computer that already has the text open. I used this approach in [SoundAlike](https://deovandski.github.io/HusbandOutWorld-SoundAlike/tech-specs/), a free page that rewrites text in the voice of characters from my light novels. It has no server that could see what a visitor types.

## The usual choices

**Option A: A cloud service under contract.** Business plans often come with promises about storage and training. This gives you the best models and the least work. If your contract allows it, start here.

**Option B: A model on your own server.** The text stays in your network. You also have to buy a graphics card, run the server, keep it secure and share it between everyone who needs it.

## Option C: The model runs in the browser

[WebLLM](https://github.com/mlc-ai/web-llm) is an open source library that runs language models inside a web page. It uses WebGPU, which lets a page use the computer's graphics card, and which is [now supported in the major browsers](https://web.dev/blog/webgpu-supported-major-browsers). You publish ordinary files. Each visitor's computer downloads the model once and does the work itself.

### Step 1: Set up the project

You need Node.js. In an empty folder:

```bash
npm init -y
npm install @mlc-ai/web-llm@0.2.89
npm install -D vite
```

### Step 2: Create the page

Save this as `index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Private summary</title>
  </head>
  <body>
    <label for="text">Customer note</label>
    <textarea id="text" rows="8" cols="60"></textarea>
    <p><button id="go" disabled>Summarize on this computer</button></p>
    <p id="status" role="status">Checking this browser...</p>
    <p id="result"></p>
    <script type="module" src="/main.js"></script>
  </body>
</html>
```

### Step 3: Put the model in a worker

A worker runs apart from the page, so typing and scrolling stay smooth while the model thinks. Save this as `worker.js`:

```js
import { WebWorkerMLCEngineHandler } from '@mlc-ai/web-llm';

const handler = new WebWorkerMLCEngineHandler();
self.onmessage = (message) => handler.onmessage(message);
```

### Step 4: Check the computer first, then load

Save this as `main.js`:

```js
const MODEL = 'Qwen3.5-4B-q4f16_1-MLC';
const go = document.querySelector('#go');
const status = document.querySelector('#status');
const text = document.querySelector('#text');
const result = document.querySelector('#result');
let engine;

async function whyNot() {
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter) return "This browser can't run the AI. Nothing was downloaded.";
  if (!adapter.features.has('shader-f16')) {
    return "This graphics card can't run this model. Nothing was downloaded.";
  }
  return '';
}

async function load() {
  const { CreateWebWorkerMLCEngine } = await import('@mlc-ai/web-llm');
  const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  return CreateWebWorkerMLCEngine(worker, MODEL, {
    initProgressCallback: (report) => { status.textContent = report.text; },
  });
}

go.addEventListener('click', async () => {
  go.disabled = true;
  try {
    engine ??= await load();
    status.textContent = 'Reading the note...';
    const reply = await engine.chat.completions.create({
      messages: [
        { role: 'system', content: 'Summarize the note in two short sentences. Use only what it says.' },
        { role: 'user', content: text.value },
      ],
      temperature: 0.2,
      max_tokens: 200,
      extra_body: { enable_thinking: false },
    });
    result.textContent = reply.choices[0].message.content;
    status.textContent = 'Done. The note stayed on this computer.';
  } catch (error) {
    status.textContent = `That didn't work: ${error.message}`;
  } finally {
    go.disabled = false;
  }
});

const problem = await whyNot();
status.textContent = problem || 'Ready. The first use downloads a few gigabytes.';
go.disabled = Boolean(problem);
```

Two details are deliberate. The page checks the graphics card before it offers the button, so nobody downloads gigabytes for nothing. Nothing large is downloaded until the visitor asks for it.

### Step 5: Run it

```bash
npx vite
```

Open the address it prints. On a computer that can't run the model, the page says so and stops there:

```text
This browser can't run the AI. Nothing was downloaded.
```

I should be clear about what was tested. That message comes from a real run in a browser without WebGPU. The rest of this short page was tested with a stand-in for the model, because the test machine had no graphics card. SoundAlike uses the same library, worker and model. Try the page on your own hardware before you build on it.

## What to know before you rely on it

- **It needs a decent graphics card.** WebLLM lists this model at about 3.9 GB of graphics memory. A larger one that SoundAlike offers needs about 6.4 GB. Many office laptops and most phones will struggle.
- **The first use is slow.** The browser has to download a few gigabytes. After that, the model is kept in the browser's storage.
- **Small models make mistakes.** Check the answers, as in [checking AI answers before anyone sees them](../check-ai-answers-before-anyone-sees-them/).
- **Downloads are still visible.** The model files come from Hugging Face and GitHub, so those companies see the computer's internet address. They do not see the text. You can host the files yourself if that matters.
- **The rest of the page counts too.** Analytics, chat widgets and browser extensions may be able to read what is typed. Keep them off this page.

Keeping the text on the computer removes one risk. Whether it meets your contract or the law is still a question for the person who handles those.

## Further enhancements

- **Lock the page down.** A Content Security Policy lists the addresses that a page may contact, and the browser blocks the rest.
- **Offer a smaller model.** WebLLM includes many. Let people with weaker computers choose one.
- **Prove it.** Open the browser's developer tools, choose the Network tab, and summarize a note. After the model has loaded, you should see no request that carries your text.

## Final Thoughts

For most tasks, a cloud model under a good contract is still the easier choice. When the text can't leave, you no longer have to choose between buying a server and giving up. For short summaries and rewrites, the computer on the desk may be enough.

If you have text that can't be sent out and a task that AI could help with, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you decide which of these three options fits.
