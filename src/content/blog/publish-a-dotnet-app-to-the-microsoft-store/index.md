---
title: "When Windows Warns People About Your App: Publishing a .NET App to the Microsoft Store"
subtitle: "Let the Store sign it, install it and update it, without putting your identity in Git."
description: "Package a .NET desktop app as MSIX for the Microsoft Store. The manifest, the commands, the rejections to avoid, and what to keep out of your repository."
date: 2026-12-22
topics: [agensi]
---

You finish a small Windows app and send a friend the installer. Windows shows a blue warning, says the publisher is unknown, and hides the button to continue. Your friend asks if you have been hacked.

This article shows how to put a .NET desktop app in the Microsoft Store, where that warning goes away. The example is my own [LED Matrix Manager](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager), a free app for the Framework Laptop 16 that has been in the Store since November 2026.

## The options

**Option A: Share the installer as it is.** This costs nothing and works everywhere. Every new user meets the warning, and some companies block unsigned apps completely.

**Option B: Buy a certificate and sign it yourself.** Your name appears instead of "unknown publisher". Certificates cost money every year, and a new one may still show warnings until enough people have installed your app.

**Option C: Publish through the Microsoft Store.** You upload a package, and [the Store signs it with a Microsoft certificate](https://learn.microsoft.com/en-us/windows/apps/publish/faq/get-started-with-the-microsoft-store). It also handles installs and updates. Registration is free for [individuals](https://blogs.windows.com/windowsdeveloper/2025/09/10/free-developer-registration-for-individual-developers-on-microsoft-store/) and, since 2026, for [companies](https://blogs.windows.com/windowsdeveloper/2026/05/07/publish-to-microsoft-store-as-a-company-now-with-free-registration-and-faster-onboarding/). The cost is a review for every version and a few rules to follow.

You can offer both. My app has an installer on GitHub and a Store version, built from the same code.

## Building the package

You need the .NET SDK and the Windows SDK, which you can add in the Visual Studio Installer. The commands below come from [the script that builds my app's Store package](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager/blob/main/tools/Build-StorePackage.ps1). I shortened them for this article, and the short version has not been run on its own, so keep the full script at hand.

### Step 1: Reserve the name

In Partner Center, create your app and reserve its name. Then open **Product identity** and note three values: the package name, the publisher and the publisher display name.

### Step 2: Write a manifest with blanks

Save this as `packaging\AppxManifest.template.xml` and change `MyApp.exe` and the description:

```xml
<?xml version="1.0" encoding="utf-8"?>
<Package
  xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
  xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
  xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
  IgnorableNamespaces="uap rescap">

  <Identity Name="{{IdentityName}}" Publisher="{{Publisher}}"
    Version="{{Version}}" ProcessorArchitecture="x64" />

  <Properties>
    <DisplayName>{{DisplayName}}</DisplayName>
    <PublisherDisplayName>{{PublisherDisplayName}}</PublisherDisplayName>
    <Logo>Assets\StoreLogo.png</Logo>
  </Properties>

  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop"
      MinVersion="10.0.19041.0" MaxVersionTested="10.0.26100.0" />
  </Dependencies>

  <Resources>
    <Resource Language="en-us" />
  </Resources>

  <Applications>
    <Application Id="App" Executable="MyApp.exe"
      EntryPoint="Windows.FullTrustApplication">
      <uap:VisualElements
        DisplayName="{{DisplayName}}"
        Description="One sentence about your app."
        BackgroundColor="transparent"
        Square150x150Logo="Assets\Square150x150Logo.png"
        Square44x44Logo="Assets\Square44x44Logo.png" />
    </Application>
  </Applications>

  <Capabilities>
    <rescap:Capability Name="runFullTrust" />
  </Capabilities>
</Package>
```

Put your three logos in `packaging\Assets`: 50, 150 and 44 pixels square, with the names used above. If you have one square picture of your logo, [New-MsixLogos](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/New-MsixLogos) makes them all from it. Its file names include the scale, such as `StoreLogo.scale-100.png`. For this package, copy the three `scale-100` files to the names above.

### Step 3: Keep your identity out of Git

Store the real values in `packaging\store-identity.json`:

```json
{
  "IdentityName": "00000Example.MyApp",
  "Publisher": "CN=00000000-0000-0000-0000-000000000000",
  "PublisherDisplayName": "Your publisher name",
  "DisplayName": "The exact name you reserved"
}
```

Then add these lines to `.gitignore`:

```text
packaging/store-identity*.json
artifacts/
```

These values are not secret, because Windows shows them for every installed app. Anyone who copies your open source project should still fill in their own.

### Step 4: Build it

In the Developer PowerShell for Visual Studio, from your project folder:

```powershell
$layout = 'artifacts\store\layout'
$version = '1.0.0'

# 1. The app and its logos
dotnet publish src\MyApp\MyApp.csproj -c Release -r win-x64 --self-contained true -o $layout "-p:Version=$version"
Copy-Item packaging\Assets $layout -Recurse -Force

# 2. The manifest, with the blanks filled in
$id = Get-Content packaging\store-identity.json -Raw | ConvertFrom-Json
$xml = Get-Content packaging\AppxManifest.template.xml -Raw
foreach ($field in $id.PSObject.Properties) {
    $value = [System.Security.SecurityElement]::Escape($field.Value)
    $xml = $xml.Replace("{{$($field.Name)}}", $value)
}
$xml = $xml.Replace('{{Version}}', "$version.0")
Set-Content "$layout\AppxManifest.xml" $xml -Encoding utf8

# 3. The package
makeappx pack /d $layout /p "artifacts\store\MyApp_$version.msix" /o
```

The full script also uses `makepri`, so that Windows can choose between several sizes of each logo.

### Step 5: Try it before you upload

Turn on Developer Mode in the Windows settings. Then install the unpacked version:

```powershell
Add-AppxPackage -Register "$layout\AppxManifest.xml"
```

Start it from the Start menu, use it for a while, and remove it in **Settings**, under **Apps**.

### Step 6: Submit

Upload the `.msix` file in Partner Center, add screenshots and a description, and answer the questions about age rating and privacy. Certification can take up to three business days.

## Rejections you can avoid

- **The name doesn't match.** `DisplayName` has to be exactly the name you reserved.
- **A hidden entry.** My first version had a second, hidden entry so that the app could start quietly with Windows. The Store calls that a "headless app" and turned it down. A startup task attached to the one visible entry did the job.
- **The version isn't higher.** Every upload needs a higher version than the last one. The fourth number stays 0.
- **`runFullTrust` needs a reason.** A normal desktop app needs this permission, and Partner Center asks why. Explain in a sentence or two what your app does that requires it.

## Further enhancements

- **Point your GitHub page at the Store.** It is the easiest route for most people.
- **Let your app notice where it came from.** Mine shows a link to the Windows startup settings in the Store version and a checkbox in the other one.
- **Build the package in GitHub Actions.** Keep the four identity values in the repository's settings.

## Final Thoughts

Most of the work is done once. After the first submission, a new version is one higher number, one script and one upload. In return, people can install your app without being told to be afraid of it.

I packaged this process as a free skill for AI coding agents, with the scripts and the manifest template: [MSIX Store Packaging](https://www.agensi.io/skills/msix-store-packaging).
