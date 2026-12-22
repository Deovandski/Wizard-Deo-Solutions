---
title: "When a NuGet Package Does Too Much: Calling Windows Directly from C#"
subtitle: "Three calls to Windows can replace a library, as long as you know what you are taking on."
description: "Replace a NuGet package with a few direct Windows calls in C#. A real example with volume and serial ports, the measured difference, and when to keep the package."
date: 2026-12-22
topics: [ai, vibe-coding, rules]
---

Your app needs one number, the volume of the speakers. You ask an AI assistant, and it adds a package. The code is four lines long and it works. You now ship an audio library that can record, mix and convert sound, and you will follow its updates for as long as your app exists.

This article shows how to get that number from Windows itself, what it saves, what it costs, and when the package is still the better choice.

## A real example

I maintain an [LED Matrix Manager](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager) for the Framework Laptop 16. It sits in the Windows tray all day, so its requirements say that it should use almost no resources and have no third-party packages at run time.

In December, a contributor named [radivent](https://github.com/radivent) added [battery and volume meters](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager/pull/1). It is a good feature and I merged it. The volume came from NAudio, a well-known .NET audio library. Before the next release, [a follow-up change](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager/commit/c062ea8) kept the meters and replaced the library with three calls to Windows.

AI assistants tend to reach for a package or a ready-made solution first. As I wrote [in the Framework forum](https://community.frame.work/t/led-matrix-windows-app-white-rabbit/85889/11), you have to push them to talk to Windows or to the USB device directly.

## The options

**Option A: Add the package.** This is the fastest way, and somebody else has already found the strange cases. You take on the package, the packages it needs, their licenses and their updates.

**Option B: Turn on the Windows SDK for .NET.** Changing the target from `net10.0-windows` to `net10.0-windows10.0.19041.0` gives C# access to the modern Windows API. It is Microsoft's own code, and it covers a lot. It also adds a large file to an app that ships with .NET included.

Here is what each one adds to this app, published for Windows with .NET included:

| Version | Size | Added |
|---|---|---|
| Direct calls | 138.8 MB | |
| With NAudio | 139.5 MB | 0.8 MB |
| With the Windows SDK for .NET | 195.5 MB | 56.7 MB |

The table shows two things. The Windows SDK is a heavy way to make one call. The audio package is not heavy at all, so size is not the reason to remove it. The reason is that the app needed three calls, and a library is one more thing to trust, license and update.

## Option C: Call Windows directly

### Step 1: Find the smallest API that answers the question

Look for the Windows function behind the package. For the speaker volume it is [Core Audio](https://learn.microsoft.com/en-us/windows/win32/coreaudio/core-audio-apis-in-windows-vista), and it takes three steps: get the list of devices, get the default speakers, read the volume.

Ask your assistant directly: "Which Windows API does this package call for this one feature?" Then check its answer on Microsoft Learn.

### Step 2: Write the call

This is a shorter version of the code in the app:

```csharp
using System.Runtime.InteropServices;

internal static class Volume
{
    private static readonly Guid DeviceEnumeratorId = new("BCDE0395-E52F-467C-8E3D-C4579291692E");

    /// <summary>The default speakers' volume in percent, or null when there are none.</summary>
    public static int? Read()
    {
        IMMDeviceEnumerator? devices = null;
        IMMDevice? speakers = null;
        IAudioEndpointVolume? volume = null;
        try
        {
            var type = Type.GetTypeFromCLSID(DeviceEnumeratorId, throwOnError: true)!;
            devices = (IMMDeviceEnumerator)Activator.CreateInstance(type)!;
            speakers = devices.GetDefaultAudioEndpoint(dataFlow: 0, role: 1); // playback, multimedia
            var iid = typeof(IAudioEndpointVolume).GUID;
            volume = (IAudioEndpointVolume)speakers.Activate(ref iid, clsCtx: 23, IntPtr.Zero); // any context
            return (int)Math.Round(volume.GetMasterVolumeLevelScalar() * 100);
        }
        catch (Exception ex) when (ex is COMException or InvalidCastException)
        {
            return null; // no speakers, or the default device is switching
        }
        finally
        {
            Release(volume);
            Release(speakers);
            Release(devices);
        }
    }

    private static void Release(object? com)
    {
        if (com is not null)
        {
            Marshal.ReleaseComObject(com);
        }
    }

    // From mmdeviceapi.h and endpointvolume.h. The order of the methods must match the headers.

    [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IMMDeviceEnumerator
    {
        void EnumAudioEndpoints(int dataFlow, int stateMask, out IntPtr devices); // never called, holds its place
        IMMDevice GetDefaultAudioEndpoint(int dataFlow, int role);
    }

    [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IMMDevice
    {
        [return: MarshalAs(UnmanagedType.IUnknown)]
        object Activate(ref Guid iid, int clsCtx, IntPtr activationParams);
    }

    [ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IAudioEndpointVolume
    {
        void RegisterControlChangeNotify(IntPtr notify);
        void UnregisterControlChangeNotify(IntPtr notify);
        uint GetChannelCount();
        void SetMasterVolumeLevel(float levelDb, ref Guid eventContext);
        void SetMasterVolumeLevelScalar(float level, ref Guid eventContext);
        float GetMasterVolumeLevel();
        float GetMasterVolumeLevelScalar();
    }
}
```

Print it with one line:

```csharp
Console.WriteLine(Volume.Read() is int v ? $"Volume: {v}%" : "No speakers");
```

### Step 3: Read the parts that can hurt you

- **The order of the methods matters.** Windows finds a method by its position in the interface and not by its name. That is why the code declares methods that it never calls. If you leave one out, the app calls the wrong function and may crash.
- **You release what you open.** The `finally` block does that. This runs twice a second in the app, so a leak would add up.
- **You handle the normal failures.** A laptop may have no speakers, or be switching to headphones at that moment.

### Step 4: Keep a way back

The same app talks to its LED modules over a serial port. Microsoft's `System.IO.Ports` package does that well, but for each open port it also [starts a task](https://github.com/dotnet/runtime/blob/main/src/libraries/System.IO.Ports/src/System/IO/Ports/SerialStream.Windows.cs) that waits for events the app never uses. The app now uses its own class of about 150 lines on top of the Windows functions.

The package is still there. Both classes implement the same small interface, and an environment variable switches back to the package if a module misbehaves. That makes it easy to find out whether the new code is at fault.

### Step 5: Write the rule down

If you skip this step, the next feature brings the next package. Add a rule like this to the file your assistant reads:

```markdown
## Packages
- Don't add a package without asking me. Tell me which feature needs it,
  which system API it wraps, and what else it brings in.
- If the feature needs only a few calls, show me the direct version.
- Keep the package for encryption, sign-in, file formats, or anything
  where a mistake is dangerous and hard to see.
```

You can check what a project really brings in with one command:

```text
dotnet list package --include-transitive
```

## When the package is the right choice

- **You use most of it.** An app that records, mixes or converts sound should use an audio library.
- **A mistake would be dangerous.** Never write your own encryption or sign-in.
- **It has to run on more than Windows.** These calls only work there.
- **It never reaches the user.** The tests in the same repository use xUnit, and there is no reason to replace it.
- **Nobody will maintain the direct version.** If nobody on the team can read it, the package is safer.

There is also a middle way. [CsWin32](https://github.com/microsoft/CsWin32) from Microsoft is a package that writes the declarations for you while the app builds. You list the names you need, and no extra library ships with your app.

## What was and wasn't tested

The sizes come from publishing the app from its repository with the .NET 10 SDK. They measure files and not memory or battery use. The shorter sample compiles without warnings, but it has not been run on Windows. The full version is the one in the app.

## Further enhancements

- **Measure before and after.** The app can write a file with its processor and memory use for each minute, which shows whether a change helped.
- **Look at what runs all the time first.** A library used once a month matters less than one that runs every second.
- **Compare notes with similar projects.** In the same forum thread, Kingof_9x, who makes the White Rabbit app for the same modules, reported saving a few MB of memory by calling Windows directly instead of loading libraries for performance counters. Moving the app from Python to Rust saved far more, from 66 MB down to 4 MB, so a package is not always the biggest cost.

## Final Thoughts

A package is a good answer to a big problem. For a small one, look at what it calls before you add it. Sometimes the answer is three functions that Windows already has, and you will understand your own app better for having called them.

If you have a .NET app that has grown heavier than it should be, [get in touch](https://www.wizarddeosolutions.com/).
