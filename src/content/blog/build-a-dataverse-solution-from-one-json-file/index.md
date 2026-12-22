---
title: "When Clicking Through the Maker Portal Isn't Enough: Building a Dataverse Solution from One JSON File"
subtitle: "Describe your tables, views and roles once, and let a script write the solution for you."
description: "Describe a small Dataverse solution in one JSON file, check it before anything is created, and turn it into a zip file you can import into a development environment."
date: 2026-12-22
topics: [power-platform]
---

You need a new set of Dataverse tables. You open the maker portal, add a table, add its columns one at a time, build a choice, then a view, then a security role. A week later someone asks for the same thing in another environment with a different publisher prefix, and you start clicking again.

This article shows how to describe a small Dataverse solution in one JSON file, check it before anything is created, and turn it into a zip file you can import.

## What Microsoft gives you

**Option A: The maker portal.** This is the right choice for a table or two. You see what you are building and Dataverse checks each step. The cost shows up later, because there is no file to review and nothing to run again.

**Option B: Export and unpack.** The Power Platform CLI can export a solution from Dataverse and unpack it into files with `pac solution export` and `pac solution unpack`. This is how you should keep a solution in source control. It starts from a solution that already exists, though, so the first build is still by hand.

Microsoft also documents creating tables from code with the [Dataverse Web API](https://learn.microsoft.com/en-us/powerapps/developer/data-platform/webapi/create-update-entity-definitions-using-web-api). It is the supported way to do this in code, and a good fit when you already have an app registration and are comfortable writing the calls.

## Where they fall short

None of these gives you a short file that a colleague can read in two minutes and say "that column should be required" before anything exists. For prototypes, demos and first versions, that review is where most of the time is saved.

## Option C: One JSON file and a script

[New-DataverseSolution](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/New-DataverseSolution) is an open source Python script from my collection. It reads a JSON file and writes an unmanaged solution zip. It needs Python 3.9 or later and nothing else.

**Read this before you use it.** The script writes the solution's `customizations.xml` file for you. Microsoft [does not support](https://learn.microsoft.com/en-us/power-platform/alm/when-edit-customization-file) defining tables, columns, choices or security roles by editing that file. Treat the zip as a fast way to get a first version into a development environment. Check it there, then export the solution from Dataverse and move that export forward. Never import the generated zip into production.

### Step 1: Describe the solution

Save this as `solution.json`. It holds one choice, one table with three extra columns, one view and one security role.

```json
{
  "solution": {
    "uniqueName": "ContosoProjects",
    "displayName": "Contoso Projects",
    "version": "1.0.0.0"
  },
  "publisher": {
    "uniqueName": "Contoso",
    "displayName": "Contoso",
    "prefix": "contoso",
    "optionValuePrefix": 12345
  },
  "choices": [
    {
      "name": "contoso_projectstatus",
      "displayName": "Project Status",
      "options": ["Planned", "Active", "Closed"]
    }
  ],
  "tables": [
    {
      "schemaName": "contoso_Project",
      "displayName": "Project",
      "pluralName": "Projects",
      "primaryName": { "schemaName": "contoso_Name", "displayName": "Name" },
      "columns": [
        { "type": "choice", "schemaName": "contoso_Status", "displayName": "Status",
          "choice": "contoso_projectstatus", "default": "Planned" },
        { "type": "date", "schemaName": "contoso_StartDate", "displayName": "Start Date" },
        { "type": "lookup", "schemaName": "contoso_Customer", "displayName": "Customer",
          "target": "Account" }
      ],
      "views": [
        {
          "name": "Active projects",
          "columns": ["contoso_Name", "contoso_Status", "contoso_StartDate"],
          "filter": [{ "column": "contoso_Status", "value": "Active" }]
        }
      ]
    }
  ],
  "roles": [
    { "name": "Contoso Project User", "tables": { "contoso_Project": "write" } }
  ]
}
```

### Step 2: Check it before you build it

```bash
python3 New-DataverseSolution.py solution.json --dry-run
```

The dry run prints what would be created and writes nothing:

```text
note: contoso_Project.contoso_Customer points at Account, which isn't in this file; it must already exist, and target must be its schema name (for example Account)
ContosoProjects 1.0.0.0 (publisher Contoso): 1 tables, 1 choices, 0 environment variables
  contoso_Project  Project; primary name contoso_Name; contoso_Status (choice), contoso_StartDate (date), contoso_Customer (lookup)
  choice contoso_projectstatus: Planned, Active, Closed
  contoso_Project: views Active projects; forms none
  role Contoso Project User: contoso_Project write
dry run: nothing written
```

Mistakes stop here instead of halfway through an import. If you forget the prefix on a column, you get this:

```text
error: column StartDate doesn't start with the publisher prefix contoso_
```

### Step 3: Build the zip

Run the same command without `--dry-run`:

```bash
python3 New-DataverseSolution.py solution.json
```

For this example, the 45 lines of JSON become `ContosoProjects_1_0_0_0_unmanaged.zip`, with about 1,200 lines of XML inside that you did not have to write.

### Step 4: Import it into a development environment

1. In the maker portal, go to **Solutions** and select **Import solution**.
2. Pick the zip file and finish the import.
3. Select **Publish all customizations**.
4. Open the table, the view and the role, and check each one. The output in this article comes from the script, so this is where you confirm the result in Dataverse.

### Step 5: Export it and move the export forward

Once it looks right, export the solution from the development environment. That export is what belongs in source control, and what you promote to test and production.

## Further enhancements

- **Add more to the file.** The script also handles forms, environment variables, a model-driven app, plug-in assemblies, custom APIs and cloud flows.
- **Change it and build again.** Component IDs come from the names, so a new build is made to update the same tables instead of adding copies. Raise the version number each time.
- **Know the limits.** Many-to-many relationships, alternate keys, charts, dashboards and business rules are not covered. Removing a column from the JSON does not delete it from Dataverse.

## Final Thoughts

The maker portal is still the best place for small changes, and the Web API is the supported route for code. A JSON file fits in between. It gives you something to review, repeat and hand to a colleague while the design is still cheap to change.

If you would like help designing or cleaning up a Dataverse solution, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help.
