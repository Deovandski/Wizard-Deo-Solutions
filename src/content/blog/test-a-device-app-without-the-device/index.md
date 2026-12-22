---
title: "When You Can't Test Without the Hardware: Building a Fake Device in C#"
subtitle: "Put a small interface between your code and the cable, and pull the plug in a test."
description: "Test C# code that talks to a serial device without owning the device. Use an interface, a fake port and a fake clock to rehearse unplugged cables."
date: 2026-12-22
topics: [vibe-coding, ai]
---

Your app reads the weight from a shipping scale. It works on your desk. In the warehouse somebody pulls the cable, another program grabs the port, or the scale prints an error, and the app shows the last weight as if it were the current one. You can't rehearse any of that, because the only scale is in the warehouse.

This article shows how to replace the device with a small stand-in, so that you can test a pulled cable in a few milliseconds.

## The options

**Option A: Test by hand.** You need this at least once with every real device, because only the device knows how it behaves. You won't repeat ten steps by hand after each change, though.

**Option B: A virtual serial port.** A program creates two ports that are connected to each other, and a second program plays the device. It tests everything, including the port itself. It is also one more thing to install on every computer, and pulling a cable in the middle of a message is hard to arrange.

**Option C: A fake behind an interface.** Your code talks to an interface with three methods. In the app, that is the serial port. In a test, it is a class that does what you tell it to.

I used Option C for [LED Matrix Manager](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager), a Windows app that draws on the LED modules of a Framework laptop. The modules are real hardware on a USB serial port. [Its tests](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager/blob/main/tests/LedMatrix.Core.Tests/MatrixDeviceTests.cs) need none of it: 118 of them finish in under a second, even on a Linux machine with no such laptop near it. They cover a port that another app is using, a cable that comes out, and a module that must hear from the app before it falls asleep.

It matters even more with an AI assistant. The assistant can't hold a cable, so without a fake it can only tell you that the code looks right.

## Building it

### Step 1: Draw the line

Put as little as possible behind the interface. Save this in `Scale.cs`:

```csharp
public interface IScalePort
{
    /// <summary>Throws UnauthorizedAccessException when another app holds the port.</summary>
    void Open();
    void Close();
    /// <summary>One line from the scale, or null when nothing came in time.</summary>
    string? ReadLine(TimeSpan timeout);
}
```

The comments are part of the design. They say what a busy port and a silent scale look like, so the fake and the real one behave the same way.

### Step 2: Write the part that thinks

```csharp
public enum ScaleStatus { NotConnected, PortBusy, Connected, NoReading }

public sealed class ScaleReader(IScalePort port, TimeProvider clock)
{
    private bool _open;
    private DateTimeOffset _nextTry = DateTimeOffset.MinValue;

    public ScaleStatus Status { get; private set; } = ScaleStatus.NotConnected;
    public decimal? Kilograms { get; private set; }

    public void Poll()
    {
        if (!_open && !TryOpen()) return;
        try
        {
            var line = port.ReadLine(TimeSpan.FromSeconds(1));
            if (!decimal.TryParse(line?.Replace("kg", ""), CultureInfo.InvariantCulture, out var weight))
            {
                Lose(ScaleStatus.NoReading);   // silence, or a line that makes no sense
                return;
            }
            Kilograms = weight;
            Status = ScaleStatus.Connected;
        }
        catch (IOException)
        {
            Lose(ScaleStatus.NotConnected);
        }
    }

    private bool TryOpen()
    {
        if (clock.GetUtcNow() < _nextTry) return false;
        try
        {
            port.Open();
            return _open = true;
        }
        catch (UnauthorizedAccessException) { Lose(ScaleStatus.PortBusy); }
        catch (IOException) { Lose(ScaleStatus.NotConnected); }
        return false;
    }

    private void Lose(ScaleStatus why)
    {
        port.Close();
        _open = false;
        _nextTry = clock.GetUtcNow().AddSeconds(5);
        Kilograms = null;   // never show an old weight as if it were new
        Status = why;
    }
}
```

The project needs `System.Globalization` among its usings. `TimeProvider` is part of .NET 8 and later. The class asks it for the time instead of reading the clock directly, and that is what lets a test skip five seconds.

### Step 3: Write the fakes

```csharp
internal sealed class FakePort : IScalePort
{
    public Queue<string?> Lines { get; } = new();
    public Exception? OpenError { get; set; }
    public Exception? ReadError { get; set; }
    public int Opened { get; private set; }

    public void Open()
    {
        Opened++;
        if (OpenError is not null) throw OpenError;
    }

    public void Close() { }

    public string? ReadLine(TimeSpan timeout)
    {
        if (ReadError is not null) throw ReadError;
        return Lines.TryDequeue(out var line) ? line : null;
    }
}

internal sealed class FakeClock : TimeProvider
{
    private DateTimeOffset _now = new(2026, 12, 22, 9, 0, 0, TimeSpan.Zero);
    public override DateTimeOffset GetUtcNow() => _now;
    public void Advance(TimeSpan by) => _now += by;
}

public sealed class ScaleReaderTests
{
```

Microsoft also has a ready-made [FakeTimeProvider](https://learn.microsoft.com/en-us/dotnet/core/extensions/timeprovider-testing). For one method, these five lines are enough.

### Step 4: Pull the plug

These tests use xUnit:

```csharp
public sealed class ScaleReaderTests
{
    private readonly FakePort _port = new();
    private readonly FakeClock _clock = new();

    [Fact]
    public void Waits_before_it_tries_a_busy_port_again()
    {
        _port.OpenError = new UnauthorizedAccessException();
        var scale = new ScaleReader(_port, _clock);

        scale.Poll();
        scale.Poll();
        Assert.Equal(ScaleStatus.PortBusy, scale.Status);
        Assert.Equal(1, _port.Opened);

        _port.OpenError = null;
        _port.Lines.Enqueue("3.10 kg");
        _clock.Advance(TimeSpan.FromSeconds(5));
        scale.Poll();
        Assert.Equal(ScaleStatus.Connected, scale.Status);
    }

    [Fact]
    public void Forgets_the_weight_when_the_cable_is_pulled()
    {
        _port.Lines.Enqueue("12.40 kg");
        var scale = new ScaleReader(_port, _clock);
        scale.Poll();

        _port.ReadError = new IOException("unplugged");
        scale.Poll();
        Assert.Equal(ScaleStatus.NotConnected, scale.Status);
        Assert.Null(scale.Kilograms);
    }
}
```

With tests for a normal reading, a silent scale and a line like `ERR 04` as well, the result is:

```text
Passed!  - Failed:     0, Passed:     5, Skipped:     0, Total:     5, Duration: 34 ms
```

Then check that the tests can fail. Remove the line `Kilograms = null;` and run them again. `Forgets_the_weight_when_the_cable_is_pulled` fails, which is the exact bug from the start of this article.

### Step 5: Connect the real port

```csharp
using System.IO.Ports;

public sealed class SerialScalePort(string name) : IScalePort
{
    private readonly SerialPort _port = new(name, 9600);

    public void Open() => _port.Open();
    public void Close() => _port.Close();

    public string? ReadLine(TimeSpan timeout)
    {
        _port.ReadTimeout = (int)timeout.TotalMilliseconds;
        try { return _port.ReadLine(); }
        catch (TimeoutException) { return null; }
    }
}
```

This class needs the `System.IO.Ports` package. It compiles, but no test touches it, so keep it as thin as this. Everything that makes a decision belongs on the other side of the line.

## What this does not do

- **A fake only knows what you taught it.** If the real scale sends grams, every test still passes. Write down a few real answers from the device and use those in your tests.
- **It doesn't test the port.** The speed, the cable and the driver need Option A, on the real device. The code above has not been connected to a scale.
- **It doesn't cover two things happening at once.** If you poll from one thread and read `Kilograms` from another, that needs its own design.

## Further enhancements

- **Record a real session.** Save what the device sent for ten minutes, and play it back through the fake.
- **Start each bug with a test.** When the warehouse reports something new, teach it to the fake first and watch the test fail.
- **Count the messages.** My LED tests also check that a picture the module already shows isn't sent again, which keeps the cable quiet.

## Final Thoughts

You don't need the device to test what your code does when the device misbehaves. You need one small interface, and the patience to write down how things go wrong.

If you have a Windows app that talks to equipment and nobody dares to change it, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help.
