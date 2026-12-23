---
title: "When an Idle App Never Rests: Building a Clock That Waits"
subtitle: "Ask when the next change is due, and sleep until then."
description: "Replace a timer that checks twenty times a second with one that sleeps until something is due. Working C#, a one-hour test in a moment, and four traps."
date: 2026-12-23
topics: [vibe-coding]
---

Your app shows the time in a corner of the screen. It has nothing else to do. Still, it wakes up twenty times a second, all day long, looks at the clock, finds that it is still 9:41, and goes back to sleep.

One such app is hard to notice. A laptop runs many programs at once, and a processor saves the most power when it is left alone for a while. This article shows how to replace the fixed timer with one that knows when the next change is due.

## The options

**Option A: A fast timer.** Check every 50 milliseconds and act when something changed. It is the easiest code to write, and it can't miss anything. For a game that draws a new picture every time, it is right.

**Option B: A slower timer.** Check once a second. This is twenty times better, and it brings a new problem: the minute now changes up to a second late.

**Option C: Sleep until it is due.** Every time the app wakes up, it does its work, works out when the next change comes, and sets the timer for that moment. If nothing will change, it doesn't set one.

Option C fits anything that knows its own future: clocks, slow animations, reminders, retries and data that expires.

## Building it

The examples need the .NET 10 SDK. Each one is a single file that you start with `dotnet run`.

### Step 1: Count what you have

This is the usual version, with a counter added. Save it as `fixed.cs`:

```csharp
var wakes = 0;
var shown = "";
using var timer = new Timer(_ =>
{
    Interlocked.Increment(ref wakes);
    var text = DateTime.Now.ToString("HH:mm");
    if (text != shown)
    {
        shown = text;
        Console.WriteLine(text);
    }
}, null, 0, 50);

Thread.Sleep(TimeSpan.FromMinutes(2));
Console.WriteLine($"woke up {wakes} times");
```

```text
$ dotnet run fixed.cs
03:18
03:19
03:20
woke up 2401 times
```

Three useful wake-ups, and 2,398 that found nothing to do.

### Step 2: Let the work say when it is next needed

Save this as `due.cs`. The work is a function that returns how long to wait. `null` means that nothing will change until somebody calls `Wake()`.

```csharp
var wakes = 0;
using var clock = new DueClock(now =>
{
    Interlocked.Increment(ref wakes);
    Console.WriteLine(now.ToString("HH:mm"));
    return Due.NextMinute(now);
});

Thread.Sleep(TimeSpan.FromMinutes(2));
Console.WriteLine($"woke up {wakes} times");

static class Due
{
    // The time left in this minute, plus a little, so that we never wake up just before it ends.
    public static TimeSpan NextMinute(DateTimeOffset now) =>
        TimeSpan.FromMinutes(1)
        - TimeSpan.FromTicks(now.TimeOfDay.Ticks % TimeSpan.TicksPerMinute)
        + TimeSpan.FromMilliseconds(20);
}

/// Runs "work", then sleeps for as long as "work" says. Null means: sleep until Wake() is called.
sealed class DueClock : IDisposable
{
    static readonly TimeSpan Shortest = TimeSpan.FromMilliseconds(50);
    readonly Lock gate = new();
    readonly Func<DateTimeOffset, TimeSpan?> work;
    readonly Timer timer;
    bool disposed;

    public DueClock(Func<DateTimeOffset, TimeSpan?> work)
    {
        this.work = work;
        timer = new Timer(_ => Run());
        Wake();
    }

    /// Call this when something changed: new settings, or the computer woke up.
    public void Wake()
    {
        lock (gate)
        {
            if (!disposed) timer.Change(TimeSpan.Zero, Timeout.InfiniteTimeSpan);
        }
    }

    void Run()
    {
        lock (gate)
        {
            if (disposed) return;
            TimeSpan? due = Shortest;          // if the work fails, try again soon
            try { due = work(DateTimeOffset.Now); }
            catch (Exception e) { Console.Error.WriteLine(e.Message); }
            if (due < Shortest) due = Shortest;
            timer.Change(due ?? Timeout.InfiniteTimeSpan, Timeout.InfiniteTimeSpan);
        }
    }

    public void Dispose()
    {
        lock (gate) { disposed = true; timer.Dispose(); }
    }
}
```

```text
$ dotnet run due.cs
03:18
03:19
03:20
woke up 3 times
```

The picture is the same, and the minute changes at the same moment. The app was awake three times.

### Step 3: Combine several things

An app rarely shows only one thing. Give each part its own answer, and sleep until the earliest of them. This program jumps through one hour without waiting for it, so you can check the plan before you build it. Save it as `simulate.cs`:

```csharp
Report("clock, HH:mm", now => Minute(now));
Report("counter, once a second", now => TimeSpan.FromSeconds(1));
Report("still picture", now => null);
Report("clock and counter", now => Earliest(Minute(now), TimeSpan.FromSeconds(1)));

static void Report(string name, Func<DateTimeOffset, TimeSpan?> next)
{
    var now = new DateTimeOffset(2026, 12, 23, 9, 0, 12, TimeSpan.Zero);
    var end = now.AddHours(1);
    var wakes = 0;
    while (now < end)
    {
        wakes++;
        if (next(now) is not { } due) break;
        now += due;
    }
    Console.WriteLine($"{name,-24} {wakes,5} wake-ups in an hour");
}

static TimeSpan Minute(DateTimeOffset now) =>
    TimeSpan.FromMinutes(1) - TimeSpan.FromTicks(now.TimeOfDay.Ticks % TimeSpan.TicksPerMinute)
    + TimeSpan.FromMilliseconds(20);

static TimeSpan? Earliest(TimeSpan? a, TimeSpan? b) => a is null ? b : b is null || a < b ? a : b;
```

```text
$ dotnet run simulate.cs
clock, HH:mm                61 wake-ups in an hour
counter, once a second    3600 wake-ups in an hour
still picture                1 wake-ups in an hour
clock and counter         3600 wake-ups in an hour
```

The last line is worth a thought. One part that wants every second sets the pace for the whole app. If the seconds on your clock aren't important, leaving them out saves 59 of 60 wake-ups.

### Step 4: Wake it when the world changes

A fixed timer hides a mistake that this version doesn't forgive: if something changes and nobody calls `Wake()`, the screen stays old. Call it in these places:

- after a setting or the content changed;
- when the window becomes visible again;
- when the computer comes back from sleep;
- when the clock or the time zone was changed.

This list is short, and it is the real work of the change. Ask your AI assistant for it: "List every event that can change what we show, and where we wake the clock for it."

## Four traps

- **Waking up a moment too early.** If the timer fires at 9:41:59.99, the app shows 9:41 again. The extra 20 milliseconds in `NextMinute` push it safely over the line.
- **A wait of zero.** A wrong calculation can ask for zero milliseconds, again and again, and use a whole processor core. `Shortest` puts a floor under it.
- **An error that stops the clock.** A fixed timer simply comes back. This one is only set again at the end of the work, so an error would silence it for good. The `catch` keeps a next attempt.
- **Skipping when busy.** With a fixed timer, it is common to skip a turn if the last one is still running. Here a skipped turn is the last turn. `Run()` waits for the lock instead.

There is one gain that you get for free. Microsoft's documentation [warns](https://learn.microsoft.com/dotnet/api/system.threading.timer) that a repeating timer can call your code twice at the same time when the work takes longer than the interval. A timer that is set again after the work can't get ahead of itself.

## Where this comes from

[Deo's LED Matrix Manager](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager), a tray app that Claude wrote under my architecture, made this change in [its performance pass](../push-ai-written-code-to-be-fast/). It also changed the worker that talks to each LED panel. It used to wake up every second to look for work, and now it sleeps until something is sent, or until the next sign of life that the panel needs. In a comparison with simulated panels, showing a clock went from 6,479 thread wake-ups a minute to 29.

The app's own log on my Framework Laptop 16 shows the same idea at work. With falling snow at 8 steps a second, its clock woke up 480 times a minute, which is exactly 8 a second. With the lid closed and the LEDs off, it didn't wake up at all.

That app adds one more idea. Time only counts while its clock runs, so an animation that was paused continues where it stopped, and doesn't jump ahead.

## What this does not do

- **It isn't exact to the millisecond.** The same documentation says that the timer follows the system clock, which moves in steps of about 15 milliseconds on older versions of Windows. For sound or fast games, you need another kind of timer.
- **It doesn't help when you really poll.** If you wait for a file, a device or a message, use the event that the system offers for it. Only ask again and again when there is none.
- **It wasn't measured on a battery.** The programs in this article ran on Linux, and they count wake-ups. The laptop's log counts them too, and it was only added after the change. How much time a laptop gains depends on everything else that runs on it.

## Further enhancements

- Use .NET's `TimeProvider` instead of `DateTimeOffset.Now`, so that your tests can move the clock. [Test a device app without the device](../test-a-device-app-without-the-device/) shows how.
- Write the number of wake-ups to [a performance log](../log-performance-once-a-minute/) and look at it after a week.
- Search your code for repeating timers, and add a comment to each one that stays, with the reason.

## Final Thoughts

"Check often" feels safe, and that is why it is everywhere. "When is this next due?" is a better question, because it makes you say what your app is waiting for. Once you know that, most of the work disappears.

If you have software that is busy doing nothing, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you find out what it is waiting for.
