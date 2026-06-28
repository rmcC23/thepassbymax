# THE PASS — Schedule Builder Architecture Verification Report
**Date:** 2026-06-25  
**Status:** Compatibility layer implemented. No production data modified. No migrations executed.

---

## 1. Entity Read Map — Current State

| Screen | Entities Read | Architecture |
|--------|--------------|--------------|
| **ScheduleBuilder** | ScheduleShift (curr+prev week), Employee, Department, TimeOffRequest, StaffAvailability | Legacy |
| **ScheduleCommandCenter** | ScheduleShift, Employee, TimeOffRequest (pending), ShiftSwapRequest (pending) | Legacy |
| **PublishedSchedules** | ScheduleShift (status=published) | Legacy |
| **OpenShifts** | ScheduleShift (is_open_shift), Employee, ShiftSwapRequest | Legacy |
| **ShiftMarketplace** | ShiftSwapRequest, ScheduleShift, Employee | Legacy |
| **TimeOffManagement** | TimeOffRequest, Employee | No shift entity |
| **AvailabilityManagement** | StaffAvailability, Employee | No shift entity |
| **ScheduleTemplates** | WeeklyScheduleTemplate, ShiftTemplate, ForecastedSales, Venue | No shift entity |
| **LaborForecasting** | ScheduleShift, ForecastedSales, ActualSales | Legacy |
| **CoverageAnalytics** | ScheduleShift | Legacy |
| **LaborReports** | ScheduleShift, TimeEntry | Legacy |
| **TimeAttendance** | TimeEntry | No shift entity |

### New Architecture Entities (currently unused by all screens)
| Entity | Purpose |
|--------|---------|
| **Shift** | Demand slot — what needs to be staffed (no person attached) |
| **ShiftAssignment** | Who fills a Shift — FK to Shift + Employee |
| **SchedulePeriod** | Parent container for Shift records (replaces week_start pattern) |
| **Position** | FK-normalized role (replaces position_name string in ScheduleShift) |

---

## 2. Dual-Read Compatibility Layer — Implementation

### Files Created
| File | Purpose |
|------|---------|
| `lib/scheduleArchitecture.js` | Config — per-screen architecture version flag |
| `hooks/useScheduleShifts.js` | Dual-read hook — normalizes both sources to identical shape |
| `lib/scheduleArchitectureReport.md` | This document |

### Architecture Version Config (`lib/scheduleArchitecture.js`)
All screens currently set to `"legacy"`. Valid values:
- `"legacy"` — reads ScheduleShift only (current behavior, no change)
- `"dual"` — reads both, logs parity mismatches, renders from legacy
- `"new"` — reads Shift + ShiftAssignment only

### Normalized Shift Shape
The hook always returns shifts in the ScheduleShift field shape regardless of source, so **screens require zero rendering changes** during migration.

---

## 3. Screen Migration Strategy

### Phase 0 — Foundation (COMPLETE)
- [x] Architecture config created
- [x] Dual-read hook implemented
- [x] Normalization maps for both directions
- [x] Parity logging in dual mode
- [x] No existing files modified

### Phase 1 — Verification (per screen)
For each screen ready to migrate:
1. Change its `SCHEDULE_ARCH_VERSION` entry from `"legacy"` → `"dual"`
2. Import `useScheduleShifts` in that screen (no rendering changes needed)
3. Monitor console for parity mismatch warnings
4. Confirm shift counts match per date for 1+ full weeks

### Phase 2 — Cutover (per screen)
1. Change entry from `"dual"` → `"new"`
2. Remove legacy `useQuery` import for that screen
3. Verify UI is identical

### Recommended Migration Order (lowest risk first)
1. `CoverageAnalytics` — read-only analytics, no mutations
2. `LaborForecasting` — read-only analytics, no mutations
3. `LaborReports` — read-only reports, no mutations
4. `PublishedSchedules` — read-only view
5. `OpenShifts` — read + assign mutations
6. `ScheduleCommandCenter` — read + LLM autofill
7. `ScheduleBuilder` — most complex, migrate last

---

## 4. Identified Architecture Issues (from verification pass)

| ID | Severity | Finding |
|----|----------|---------|
| A-01 | Medium | `ScheduleShift` is fetched twice concurrently on the home screen — once by `Scheduling.jsx` (`["shifts-page"]`) and once by `ScheduleCommandCenter` (`["shifts-scc5"]`) with different cache keys, causing two separate API calls |
| A-02 | Low | `MaxAlertCard` component is fully implemented in `ScheduleBuilder.jsx` but never rendered — replaced by an inline IIFE status banner |
| A-03 | Medium | `doMaxFill()`, `doPublish()`, `copyPrevWeek()`, `confirmOverride()` write to `ScheduleShift` directly, bypassing React Query mutations — no `isPending` state, no optimistic updates, no error recovery |
| A-04 | Low | `parseISO` imported in `ScheduleBuilder.jsx` but never called |
| A-05 | High | `MaxScheduleSheet` receives `conflictMap={{}}` from shell — never sees real conflict data from `ScheduleBuilder`'s computed conflict map |
| A-06 | Low | `ScheduleCommandCenter.loadRecs()` fires an LLM call on every week navigation including backward navigation — no result memoization per week |
| A-07 | Low | `StaffAvailability` is fetched with an empty filter `{}` in `ScheduleBuilder` — loads all availability records, not scoped to the current week |

---

## 5. Validation Tests

Run these manual checks after setting any screen to `"dual"` mode:

```
Test 1 — Count parity
  Open browser console. Navigate to the screen.
  Confirm: "[ScheduleArch][<Screen>] Dual-read parity OK" message appears.
  Fail condition: "DUAL-READ PARITY MISMATCH" with non-zero mismatches.

Test 2 — Zero rendering change
  With arch="dual", the UI must look and behave identically to arch="legacy".
  Shifts, counts, conflict badges, and labor costs must match.

Test 3 — Rollback
  Set the screen back to "legacy" in scheduleArchitecture.js.
  Reload. Confirm the screen works identically to before the test.

Test 4 — New arch empty-state safety
  With arch="new" and zero Shift records in DB:
  The screen must render its empty state (no crashes, no blank screen).
  The legacy entity is untouched.
```

---

## 6. Rollback Plan

**Full rollback — 30 seconds:**
1. Open `lib/scheduleArchitecture.js`
2. Change any migrated screen back to `"legacy"`
3. Save — the screen immediately reverts to its original query path

**Complete removal — 2 minutes:**
1. Delete `lib/scheduleArchitecture.js`
2. Delete `hooks/useScheduleShifts.js`
3. No other files were modified — all existing screens continue working

**Database:** No entities were added, removed, or modified. Rollback requires zero database operations.