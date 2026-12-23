---
title: "When You Can't Run .NET: Reading a DLL in Pure Python"
subtitle: "The name, the version, the signature and the classes are all in the file, if you know where to look."
description: "Read a .NET DLL with 170 lines of Python and no packages: its name, version, public key token, and the classes that implement a Dataverse plug-in."
date: 2026-12-23
topics: [power-platform]
---

You have a DLL with Dataverse plug-ins, and a script that packages it. The package needs the exact version of the DLL, its public key token and the full name of every plug-in class. You could type them into a settings file. Then somebody raises the version to 1.5, forgets the settings file, and the package describes a DLL that no longer exists.

The DLL knows all of this already. This article shows how to read it with plain Python, with no packages and no .NET on the machine. It is the nerdy way, and it shows what is really inside a file that most of us only ever copy around.

## The options

**Option A: Ask .NET.** `AssemblyName.GetAssemblyName` gives you the name, version and token in one line. For the classes, Microsoft has [MetadataLoadContext](https://learn.microsoft.com/dotnet/standard/assembly/inspect-contents-using-metadataloadcontext), which examines types without running any code from the DLL. You have to point it to the DLLs that yours depends on. If .NET is installed, start here.

**Option B: A Python package.** [dnfile](https://pypi.org/project/dnfile/) reads .NET files and does much more than this article. If your script may have dependencies, it is the sensible choice.

**Option C: Read the bytes.** The format is a public standard, [ECMA-335](https://ecma-international.org/publications-and-standards/standards/ecma-335/), and we need only a small part of it. It makes sense for a script that people copy to a server and run as it is, and that is why my own script does it.

## Building it

The six blocks below go into one file, `read_dll.py`, in this order.

### Step 1: Find the .NET part of the file

A .NET DLL is an ordinary Windows file first. It starts with the letters `MZ`, says where its real header is, and that header has a list of 16 folders. Entry 14, counting from zero, belongs to .NET. If it is empty, you have a native DLL.

```python
import hashlib
import struct
import sys

data = open(sys.argv[1], "rb").read()


def u16(at):
    return struct.unpack_from("<H", data, at)[0]


def u32(at):
    return struct.unpack_from("<I", data, at)[0]


if data[:2] != b"MZ":
    sys.exit("not a Windows program or DLL")
pe = u32(0x3C)                                   # where the real header starts
if data[pe:pe + 4] != b"PE\0\0":
    sys.exit("no PE header")
section_count, optional_size = u16(pe + 6), u16(pe + 20)
optional = pe + 24
folders = optional + (96 if u16(optional) == 0x10B else 112)   # 32-bit or 64-bit
sections = optional + optional_size
cli = u32(folders + 14 * 8)                      # entry 14 is the .NET header
if not cli:
    sys.exit("no .NET inside: this is a native DLL")


def offset(address):
    """Turn an address in memory into a position in the file."""
    for i in range(section_count):
        s = sections + i * 40
        size, start, raw = max(u32(s + 8), u32(s + 16)), u32(s + 12), u32(s + 20)
        if start <= address < start + size:
            return address - start + raw
    sys.exit("address outside every section")
```

The `offset` function matters more than it looks. The file gives every location as an address in memory, after Windows has loaded it. We read the file from disk, where the parts sit closer together, so each address has to be translated.

### Step 2: Find the streams

The .NET part starts with the letters `BSJB` and a short list of streams. We need three of them: `#~` has the tables, `#Strings` has the names, and `#Blob` has everything else, including the public key.

```python
root = offset(u32(offset(cli) + 8))              # starts with the letters BSJB
at = root + 16 + u32(root + 12)                  # skip the version text
streams, count = {}, u16(at + 2)
at += 4
for _ in range(count):
    start = u32(at)
    end = data.index(b"\0", at + 8)
    streams[data[at + 8:end].decode()] = root + start
    at += 8 + ((end - at - 8) // 4 + 1) * 4      # names are padded to 4 bytes
```

### Step 3: Describe the tables

This is the surprise. A .NET DLL contains a small relational database. There is a table of types, a table of methods, a table of which type implements which interface, and rows point to rows in other tables.

The tables sit one after the other, with no list of where each one begins. The one that has the DLL's name and version is number 32. To find it, you have to know how wide a row is in each table before it.

```python
# s, g, b: a position in the text, GUID or blob heap. T(n): a row in table n.
# C(bits, ...): a row in one of several tables. A plain number: that many bytes.
def T(n):
    return ("T", n)


def C(bits, *tables):
    return ("C", bits, tables)


TYPE = C(2, 0x02, 0x01, 0x1B)
METHOD = C(1, 0x06, 0x0A)
SEMANTICS = C(1, 0x14, 0x17)
ANY = C(5, 0x06, 0x04, 0x01, 0x02, 0x08, 0x09, 0x0A, 0x00, 0x0E, 0x17, 0x14, 0x11,
        0x1A, 0x1B, 0x20, 0x23, 0x26, 0x27, 0x28, 0x2A, 0x2C, 0x2B)
COLUMNS = {
    0x00: [2, "s", "g", "g", "g"],
    0x01: [C(2, 0x00, 0x1A, 0x23, 0x01), "s", "s"],              # TypeRef
    0x02: [4, "s", "s", TYPE, T(0x04), T(0x06)],                 # TypeDef
    0x03: [T(0x04)], 0x04: [2, "s", "b"], 0x05: [T(0x06)],
    0x06: [4, 2, 2, "s", "b", T(0x08)], 0x07: [T(0x08)], 0x08: [2, 2, "s"],
    0x09: [T(0x02), TYPE],                                       # InterfaceImpl
    0x0A: [C(3, 0x02, 0x01, 0x1A, 0x06, 0x1B), "s", "b"],
    0x0B: [2, C(2, 0x04, 0x08, 0x17), "b"],
    0x0C: [ANY, C(3, 0x06, 0x0A), "b"], 0x0D: [C(1, 0x04, 0x08), "b"],
    0x0E: [2, C(2, 0x02, 0x06, 0x20), "b"], 0x0F: [2, 4, T(0x02)],
    0x10: [4, T(0x04)], 0x11: ["b"], 0x12: [T(0x02), T(0x14)], 0x13: [T(0x14)],
    0x14: [2, "s", TYPE], 0x15: [T(0x02), T(0x17)], 0x16: [T(0x17)],
    0x17: [2, "s", "b"], 0x18: [2, T(0x06), SEMANTICS],
    0x19: [T(0x02), METHOD, METHOD], 0x1A: ["s"], 0x1B: ["b"],
    0x1C: [2, C(1, 0x04, 0x06), "s", T(0x1A)], 0x1D: [4, T(0x04)],
    0x1E: [4, 4], 0x1F: [4],
    0x20: [4, 2, 2, 2, 2, 4, "b", "s", "s"],                     # Assembly
}
```

### Step 4: Work out the widths

The format saves space where it can. A row number takes two bytes in a small DLL, and four bytes when the table it points to has 65,536 rows or more. The heaps work the same way, so the widths are different from one DLL to the next.

Some columns can point to several tables. Those use their lowest bits to say which table, which leaves fewer bits for the row number, and they grow to four bytes sooner.

```python
top = streams["#~"]
wide = data[top + 6]                             # which heaps need 4-byte positions
present = struct.unpack_from("<Q", data, top + 8)[0]
rows, at = {}, top + 24
for n in range(64):
    if present >> n & 1:
        rows[n] = u32(at)
        at += 4


def width(column):
    if isinstance(column, int):
        return column
    if column in ("s", "g", "b"):
        return 4 if wide & {"s": 1, "g": 2, "b": 4}[column] else 2
    if column[0] == "T":
        return 2 if rows.get(column[1], 0) < 0x10000 else 4
    _, bits, tables = column
    return 2 if max(rows.get(t, 0) for t in tables) < 1 << (16 - bits) else 4


tables = {}
for n in sorted(rows):
    if n > 0x20:
        break
    widths = [width(c) for c in COLUMNS[n]]
    tables[n] = (at, widths)
    at += rows[n] * sum(widths)


def row(n, number):
    start, widths = tables[n]
    start += (number - 1) * sum(widths)          # rows count from 1
    values = []
    for w in widths:
        values.append(u16(start) if w == 2 else u32(start))
        start += w
    return values
```

### Step 5: Read the name, version and token

The public key token isn't in the DLL's own row. The full public key is there, and the token is made from it: the last eight bytes of its SHA-1 hash, in reverse order.

```python
def text(position):
    start = streams["#Strings"] + position
    return data[start:data.index(b"\0", start)].decode("utf-8")


def blob(position):
    at = streams["#Blob"] + position
    first = data[at]
    if first < 0x80:
        size, at = first, at + 1
    elif first < 0xC0:
        size, at = (first & 0x3F) << 8 | data[at + 1], at + 2
    else:
        size, at = int.from_bytes(data[at:at + 4], "big") & 0x1FFFFFFF, at + 4
    return data[at:at + size]


def type_name(coded):
    table, number = {0: 0x02, 1: 0x01}.get(coded & 3), coded >> 2
    if table is None or not number:
        return None
    _, name, space = row(table, number)[:3]
    return ".".join(filter(None, [text(space), text(name)]))


_, major, minor, build, revision, _, key, name, _ = row(0x20, 1)
key = blob(key)
token = hashlib.sha1(key).digest()[-8:][::-1].hex() if key else "null"
print(f"{text(name)}, Version={major}.{minor}.{build}.{revision}, PublicKeyToken={token}")
```

### Step 6: Find the plug-in classes

A plug-in is a public class that implements `IPlugin`. Many projects have one base class that does this, and every real plug-in extends the base class. So the script has to follow the parents too.

```python
WANTED = "Microsoft.Xrm.Sdk.IPlugin"

interfaces = {}
for i in range(1, rows.get(0x09, 0) + 1):
    owner, interface = row(0x09, i)
    interfaces.setdefault(owner, []).append(type_name(interface))


def implements(number):
    parent = row(0x02, number)[3]
    if WANTED in interfaces.get(number, []):
        return True
    in_this_file = parent & 3 == 0 and parent >> 2
    return bool(in_this_file) and implements(parent >> 2)


for i in range(1, rows[0x02] + 1):
    flags = row(0x02, i)[0]
    public = flags & 0x7 in (1, 2)
    if public and not flags & 0xA0 and implements(i):        # not abstract, not an interface
        print("  " + type_name(i << 2))
```

Follow the parents by row number and not by name. The first version of this sample used names, and it ran in circles on four large DLLs. A nested class is stored without the name of its outer class, so two classes can look the same.

## Trying it

The test project has two real plug-ins, an abstract base class, an internal class and a helper with no plug-in in it:

```text
$ python3 read_dll.py Contoso.Plugins.dll
Contoso.Plugins, Version=1.4.0.0, PublicKeyToken=04f63955bac50526
  Contoso.Plugins.CloseProject
  Contoso.Plugins.CheckBudget
```

`CloseProject` gets its interface from the base class, and the script found it. The abstract class, the internal class and the helper are left out, as they should be.

One DLL proves little, so the same script ran on every DLL of a .NET 10 installation and its packages, and the first line was compared with the answer from .NET itself. Of 4,574 files, 4,537 gave the same name, version and token. Both refused the other 37, because those have no .NET inside.

## What this does not do

- **It sees only one file.** If your base class is in another DLL, the script can't follow it there, and it won't list the class. Read that DLL as well, or list such classes by hand.
- **It doesn't check the signature.** It reads the key that the file claims to have. It doesn't prove that the file was signed with it, or that nobody changed the file later.
- **It trusts the file.** A damaged DLL ends in a Python error. That is fine for your own builds. For files from strangers, use a tested library.
- **It stops at table 32.** Embedded resources, generic types and nested classes are described in the tables after it.

## Further enhancements

- Compare the version in the DLL with the version in your release notes, and stop the build when they differ.
- Change `WANTED` to another interface to list the parts of any program that uses plug-ins.
- My [New-DataverseSolution](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/New-DataverseSolution) script uses the same approach to register plug-ins, so the solution always matches the DLL. [Building a Dataverse solution from one JSON file](../build-a-dataverse-solution-from-one-json-file/) shows the rest of it.

## Final Thoughts

You will rarely need to read a DLL by hand. The idea behind it is useful every week, though: when a file already knows something, read it from the file. A version number that people copy into a second place will be wrong one day.

If your builds depend on numbers that somebody has to remember to change, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you find them and let the build read them instead.
