---
title: "When \"It Feels Slow\" Isn't a Bug Report: Building a Log with One Line a Minute"
subtitle: "Give your AI numbers from the real computer, not a feeling."
description: "One CSV line a minute shows what your app costs and what it was doing. Working C# to write the log, and Python to check it against a budget."
date: 2026-12-23
topics: [ai, vibe-coding]
---

You leave your new app running for an afternoon, and the laptop gets warm. You tell your AI assistant that the app feels heavy. It reads the code, finds five things that could be the reason, and changes all of them.

Did it help? You don't know, because you never had a number.

A profiler gives you numbers for the ten seconds that you watch. The trouble often starts on hour three, with the window closed. This article shows how to write one line a minute about what your app costs and what it is doing, and how to check a whole day in a moment.

## The options

**Option A: Watch the Task Manager.** It is there, and it is good for a first look. It has no memory, and it doesn't know what your app was showing at the time.

**Option B: Use a profiler.** It is the right tool once you know what to look for. Nobody runs one all day.

**Option C: Let the app write a line a minute.** The file is small, it opens in Excel, and an AI assistant can read it. A line costs one wake-up, and the app can leave it switched off until you need it.

## Building it

The writer needs the .NET 10 SDK, and the check needs Python.

### Step 1: Count what your app does

Processor time and memory come from the system. The most useful column is one that only you can add: how often your own code ran. Keep a counter that goes up by one, wherever a timer fires or a message is sent. Counting costs next to nothing, so it can stay in the app.

### Step 2: Write the difference, and the reason

Save this as `stats.cs`. The demo app at the bottom has a mistake in it on purpose.

```csharp
using System.Diagnostics;
using System.Globalization;

var every = TimeSpan.FromSeconds(args.Length > 0 ? int.Parse(args[0]) : 60);
var app = new DemoApp();
using var log = new StatsLog("stats.csv", every, () => app.State, () => app.Wakes);

app.Show("clock", every: 1000);     Thread.Sleep(every * 3);
app.Show("animation", every: 50);   Thread.Sleep(every * 3);
app.Show("still", every: 50);       Thread.Sleep(every * 3);   // the bug: nothing moves, but the timer stayed

sealed class StatsLog : IDisposable
{
    const string Header = "time,seconds,cpu_ms,working_set_mb,allocated_kb,gc,threads,wakeups,state";
    readonly string path;
    readonly Func<string> state;
    readonly Func<long> wakes;
    readonly Timer timer;
    Sample last;

    public StatsLog(string path, TimeSpan every, Func<string> state, Func<long> wakes)
    {
        (this.path, this.state, this.wakes) = (path, state, wakes);
        if (!File.Exists(path)) File.WriteAllText(path, Header + "\n");
        last = Take();
        timer = new Timer(_ => Write(), null, every, every);
    }

    void Write()
    {
        var now = Take();
        using var process = Process.GetCurrentProcess();
        File.AppendAllText(path, string.Create(CultureInfo.InvariantCulture,
            $"{now.Time:yyyy-MM-ddTHH:mm:ss},{(now.Time - last.Time).TotalSeconds:F1},{(now.Cpu - last.Cpu).TotalMilliseconds:F0},{process.WorkingSet64 / 1048576.0:F1},{(now.Allocated - last.Allocated) / 1024},{now.Gc - last.Gc},{process.Threads.Count},{now.Wakes - last.Wakes},{state()}\n"));
        last = now;
    }

    Sample Take()
    {
        using var process = Process.GetCurrentProcess();
        return new(DateTime.Now, process.TotalProcessorTime, GC.GetTotalAllocatedBytes(), GC.CollectionCount(0), wakes());
    }

    public void Dispose() => timer.Dispose();

    record Sample(DateTime Time, TimeSpan Cpu, long Allocated, int Gc, long Wakes);
}

sealed class DemoApp
{
    readonly Timer timer;
    long wakes;
    public DemoApp() => timer = new Timer(_ => Interlocked.Increment(ref wakes));
    public string State { get; private set; } = "starting";
    public long Wakes => Interlocked.Read(ref wakes);
    public void Show(string state, int every) { State = state; timer.Change(0, every); }
}
```

Two choices make this file useful:

- **Each line is the difference since the last one.** You see what this minute cost, and you don't have to subtract anything.
- **Each line says what the app was showing.** "500 ms" means nothing. "500 ms while showing a still picture" is a bug report.

It ran for nine minutes, three for each state:

```text
$ dotnet run stats.cs
$ cut -d, -f3,8,9 stats.csv
cpu_ms,wakeups,state
131,61,clock
70,60,clock
100,60,animation
557,1200,animation
564,1200,animation
565,1200,animation
511,1201,still
526,1201,still
505,1199,still
```

The last three lines show the mistake. The picture stands still, and the app works as hard as during the animation, because nobody stopped the timer. On the screen you would never see it.

### Step 3: Check it against a budget

Save this as `check.py`, and write your own limits at the top:

```python
import csv, sys
from collections import defaultdict
from statistics import median

# What each state may cost per minute: wake-ups, and milliseconds of processor time.
BUDGET = {"still": (2, 20), "clock": (61, 150), "animation": (1250, 600)}

rows = defaultdict(list)
with open(sys.argv[1], newline="") as f:
    for r in csv.DictReader(f):
        minutes = float(r["seconds"]) / 60
        rows[r["state"]].append((int(r["wakeups"]) / minutes, float(r["cpu_ms"]) / minutes))

over = False
for state, samples in rows.items():
    wakes, cpu = (median(s[i] for s in samples) for i in (0, 1))
    limit = BUDGET.get(state)
    bad = limit is None or wakes > limit[0] or cpu > limit[1]
    over |= bad
    print(f"{state:<10} {wakes:6.0f} wake-ups {cpu:5.0f} ms  {'OVER' if bad else 'ok'}")
sys.exit(over)
```

```text
$ python3 check.py stats.csv
clock          60 wake-ups   100 ms  ok
animation    1200 wake-ups   560 ms  ok
still        1201 wake-ups   511 ms  OVER
```

It uses the middle value of each state, so one odd line doesn't spoil the result. There are two of them above. The first line contains the start of the program. The third says "animation", but the minute before it still belonged to the clock, because the state is read at the end.

### Step 4: Hand it to your AI

Copy the file into the project, into a folder that Git ignores. Then ask a question that the numbers can answer:

```text
Read artifacts/stats-2026-12-23.csv. Each line covers one minute.
1. Which state costs more than our budget allows?
2. Name the timer or loop in our code that explains the number.
3. Tell me what the number should be after the fix, before you change anything.
```

The third point is the important one. An assistant that has to predict the result can be wrong, and you will notice.

## What a real computer adds

[Deo's LED Matrix Manager](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager) got a log like this right after [its performance pass](../push-ai-written-code-to-be-fast/). I had asked Claude whether it could look into the running app: "Wondering if you are able to collect more data that way." It couldn't, so it offered other ways, and I picked the daily file.

Then I asked for a switch: "Make it a checkbox for debug mode which then enables logging. I don't want to waste resources logging if there's no need." A log about waste shouldn't be one.

This is what it showed on my Framework Laptop 16, with snow on one panel, sliding text on the other and the window closed:

- **Processor:** 0.023 to 0.039% of all cores.
- **Clock:** 480 wake-ups a minute, one for each picture of the snow.
- **USB:** 474 to 480 commands to the first panel, and 2 to the second, which scrolls its text by itself.
- **With the lid closed:** no wake-ups of the clock, and nothing sent.

I also told Claude to wait: "Before you push I am going to start the program and activate debug." The logs caught three problems that the simulated panels had never shown:

- **The device goes silent.** When an LED panel wakes up, it fades its lights in, and it listens to nothing until it is done. That takes 2 seconds at normal brightness and 5 at full. The app gave up after half a second, reported an error and connected again. [The fix](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager/commit/3086977) was to wait longer, not to be faster.
- **Low priority can mean never.** The timers for saving settings, looking for devices and writing the stats ran at background priority, to be polite. An animation in the open window could hold them off, and settings were not saved. [They now run](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager/commit/b34d820) at normal priority.
- **Two devices can have the same name.** Both panels reported the same serial number, so left and right could trade places after a restart. The app now goes by the USB slot.

The second one is a warning for your log as well. If it runs on the same queue as the work that it measures, it goes missing exactly when things get busy.

## What this does not do

- **It doesn't name the slow line.** It tells you when and in which state. Take a profiler from there.
- **It hides short peaks.** A pause of half a second disappears in a minute. Log the longest pause as well if your users notice them.
- **It has no "before" unless you start early.** The log of this app was added after the performance pass, so it can't show what the pass saved. It also ran in a debug build, which is not what users get.
- **It costs a little itself.** In the test above, the clock with one wake-up a second used about 70 to 100 ms a minute, and part of that is the log.
- **It isn't for your users' data.** Write what kind of thing is on the screen, never the text itself. Keep the file on their computer, and [say so in your privacy policy](../keep-your-privacy-policy-true-with-a-build-check/).

## Further enhancements

- Start a new file each day, and delete the old ones after two weeks.
- Add the size of the managed memory. If it grows every hour, you have a leak.
- Run `check.py` after a test of an hour before each release. It ends with an error when something is over budget.

## Final Thoughts

AI can read a thousand lines of numbers faster than you can open the file. It can't sit in front of your laptop for an afternoon. So let the app keep notes, bring them to the discussion, and ask for a prediction before a fix.

If your software feels slow and nobody can say why, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you find the number first.
