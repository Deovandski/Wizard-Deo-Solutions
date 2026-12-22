---
title: "When Database Logs Aren't Enough: Building a Deep Trace Audit Framework in Dynamics 365 Finance & Operations"
subtitle: Finding the code path behind intermittent data modifications
description: Compare the standard auditing options in Dynamics 365 Finance & Operations, then build a custom trace framework that captures before/after values and the X++ call stack.
date: 2026-10-24
topics: [fo]
---

You're dealing with an intermittent issue. Users report that a record changed unexpectedly, but nobody can reproduce it on demand, and gathering a trace has been elusive. Standard auditing tells you who changed the record and when, yet the most important detail is still missing: what code path actually performed the update.

This article compares the standard auditing options available in Dynamics 365 Finance & Operations and then walks through a custom trace framework that captures before/after values and the X++ call stack.

## Option A - Database Log

Navigation: System administration > Inquiries > Database > Database log. The standard Database Log framework records inserts, updates, deletes and key field changes. It is excellent for auditing because it captures users, timestamps and old/new values. However, it was designed as an audit feature, not as a development troubleshooting framework. When trying to determine which class, batch job, integration, workflow or service changed a record, Database Log does not provide the X++ stack trace that developers often need.

## Option B - FastPath Audit Trail Data Changes

FastPath Audit Trail extends visibility into data changes and compliance reporting. It provides strong change tracking, user accountability and before/after analysis. For audit and SOX purposes it is extremely valuable. However, like most auditing products, it focuses on what changed rather than the execution context that caused the change.

## Why Execution Context Matters

The real question is rarely who changed a record. The real question is what process changed it. An update could originate from a form, workflow, SysOperation batch, OData import, Data Entity, Power Platform integration, custom service, recurring integration or custom code. Without a stack trace, developers are often forced into lengthy reproduction efforts.

## Option C - Build a Deep Trace Logger

A custom logging framework can capture record snapshots together with xSession::xppCallStack(). This effectively creates a forensic trail that points directly to the responsible code path.

## Step 1 - Create DBOperTraceLog

Create a custom table named DBOperTraceLog. Store RecId, TableId, TableName, operation type, before JSON, after JSON and stack trace text. Use memo fields for the JSON payloads and call stack.

**Fields**

- LogRecId = RecId EDT
- LogTableId = TableId EDT
- LogTableName = TableName EDT
- LogOperationType = Custom Enum EDT for operations (Insert, Update, Delete)
- LogCreatedDateTime & LogModifiedDateTime = UtcDateTime
- LogDataBefore, LogDataAfter & LogStackTrace = (Memo) String Size

**Indexes**

- Create Index (Allows Duplicates) for LogTableId, LogCreatedDateTime

![The DBOperTraceLog table in the Visual Studio designer: nine Log fields, and an index on LogTableId and CreatedDateTime](./table-design.png)

*The index in this screenshot uses CreatedDateTime. Use LogCreatedDateTime, the field `canLog` filters on in Step 2.*

## Step 2 - Create DBOperTraceService

Centralize all logging logic in a service class so every table implementation reuses the same framework. The service should handle insert, update and delete operations as well as throttling logic.

```xpp
public class DBOperTraceService
{
    public static void logInsert(Common _record)
    {
        DBOperTraceService::logRecord(
            _record,
            LogOperationType::Insert,
            '');
    }

    public static void logDelete(Common _record)
    {
        DBOperTraceService::logRecord(
            _record,
            LogOperationType::Delete,
            '');
    }

    public static void logUpdate(Common _record, Common _origRecord)
    {
        DBOperTraceLog logRec;

        if (!DBOperTraceService::canLog(_record.TableId))
        {
            return;
        }

        logRec.clear();

        logRec.LogRecId             = _record.RecId;
        logRec.LogTableId           = _record.TableId;
        logRec.LogTableName         = tableId2Name(_record.TableId);
        logRec.LogOperationType     = LogOperationType::Update;
        logRec.LogCreatedDateTime   = DateTimeUtil::utcNow();
        logRec.LogModifiedDateTime  = DateTimeUtil::utcNow();

        logRec.LogDataBefore =
            DBOperTraceService::recordToJson(_origRecord);

        logRec.LogDataAfter =
            DBOperTraceService::recordToJson(_record);

        logRec.LogStackTrace = con2Str(xSession::xppCallStack());

        logRec.insert();
    }

    private static void logRecord(
        Common _record,
        LogOperationType _operation,
        str _beforeJson)
    {
        DBOperTraceLog logRec;

        if (!DBOperTraceService::canLog(_record.TableId))
        {
            return;
        }

        logRec.clear();

        logRec.LogRecId             = _record.RecId;
        logRec.LogTableId           = _record.TableId;
        logRec.LogTableName         = tableId2Name(_record.TableId);
        logRec.LogOperationType     = _operation;
        logRec.LogCreatedDateTime   = DateTimeUtil::utcNow();
        logRec.LogModifiedDateTime  = DateTimeUtil::utcNow();

        switch (_operation)
        {
            case LogOperationType::Insert:
                logRec.LogDataAfter =
                    DBOperTraceService::recordToJson(_record);
                break;

            case LogOperationType::Delete:
                logRec.LogDataBefore =
                    DBOperTraceService::recordToJson(_record);
                break;
        }

        try
        {
            logRec.LogStackTrace = con2Str(xSession::xppCallStack());
        }
        catch
        {
            logRec.LogStackTrace =
                'Stack trace unavailable';
        }

        logRec.insert();
    }

    private static boolean canLog(TableId _tableId)
    {
        // Easy and simple protection on Log spikes and to not impact performance as badly.
        DBOperTraceLog traceLog;

        utcDateTime cutoff =
            DateTimeUtil::addMinutes(
                DateTimeUtil::utcNow(),
                -1);

        int logCount;

        select count(RecId)
            from traceLog
            where traceLog.LogTableId == _tableId
               && traceLog.LogCreatedDateTime >= cutoff;

        logCount = traceLog.RecId;

        return logCount < 20;
    }

    private static str recordToJson(Common _record)
    {
        SysDictTable dictTable = new SysDictTable(_record.TableId);
        SysDictField dictField;

        int fieldId;
        int i;

        str json = '{';

        for (i = 1; i <= dictTable.fieldCnt(); i++)
        {
            fieldId = dictTable.fieldCnt2Id(i);

            dictField = dictTable.fieldObject(fieldId);

            if (!dictField)
            {
                continue;
            }

            if (strLen(json) > 1)
            {
                json += ',';
            }

            json += strFmt(
                '"%1":"%2"',
                dictField.name(),
                any2Str(_record.(fieldId)));
        }

        json += '}';

        return json;
    }

}
```

## Step 3 - Hook Table Events

Use DataEventHandler methods for Inserted, Updating and Deleted events. This remains extension friendly and avoids modifications to base application objects.

![X++ class ProjStageTable_Extension in Visual Studio, with event handlers for the Deleted, Inserted and Updating events that call LogDelete, LogInsert and LogUpdate on a LogChanges object](./event-handlers.png)

*This screenshot calls the logging class `LogChanges`. The code below calls `DBOperTraceService`, from Step 2.*

```xpp
[ExtensionOf(tableStr(ProjStageTable))]
public final class ProjStageTable_Extension
{
    [DataEventHandler(tableStr(ProjStageTable), DataEventType::Inserted)]
    public static void ProjStageTable_onInserted(
        Common sender,
        DataEventArgs e)
    {
        DBOperTraceService::logInsert(sender);
    }

    [DataEventHandler(tableStr(ProjStageTable), DataEventType::Deleted)]
    public static void ProjStageTable_onDeleted(
        Common sender,
        DataEventArgs e)
    {
        DBOperTraceService::logDelete(sender);
    }

    [DataEventHandler(tableStr(ProjStageTable), DataEventType::Updating)]
    public static void ProjStageTable_onUpdating(
        Common sender,
        DataEventArgs e)
    {
        ProjStageTable projStageTable = sender as ProjStageTable;

        DBOperTraceService::logUpdate(
            projStageTable,
            projStageTable.orig());
    }
}
```

## Step 4 - Review gathered data

![SQL query results from DBOperTraceLog: an insert, an update and a delete of one ProjStageTable record, with the data before, the data after and the stack trace of each](./query-results.png)

## Recommended further Enhancements

Add retention policies, parameter-driven enablement, allowlists, company filters and cleanup batch jobs. For very large records consider excluding selected fields from serialization.

## Final Thoughts

Database Log and FastPath are fantastic tools for finding who changed data. When you need to know exactly what code changed the data, add stack trace logging. Once the issue recurs, the captured execution chain typically identifies the offending customization, integration or process in minutes rather than days.
