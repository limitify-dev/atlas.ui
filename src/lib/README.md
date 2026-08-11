# Atlas UI - API Integration Layer

This directory contains all API client functions and utilities for communicating with the Atlas API backend.

## API Clients

### Core APIs

- **`api.ts`** - Core API client with Bearer token handling, automatic 401→refresh→retry, and token caching
  - Exported: `api.get()`, `api.post()`, `api.patch()`, `api.put()`, `api.delete()`
  - Also exports: `invalidateTokenCache()`

### Dashboard

- **`dashboard.ts`** - Dashboard statistics and metrics
  - `getDashboardStats()` - Get comprehensive dashboard metrics
  - Types: `DashboardStats`

### Academics

- **`academics.ts`** - Attendance, conduct, and student statistics
  - `getAttendanceStats(date?)` - Get attendance breakdown
  - `getConductStats()` - Get discipline statistics
  - `getStudentStats()` - Get student population statistics
  - `getCardStats()` - Get ID card statistics
  - Types: `AttendanceStats`, `ConductStats`, `StudentStats`, `CardStats`

- **`academics-config.ts`** - Grades, sections, subjects, and classrooms
  - `getGrades()` - Get all grades/levels
  - `getSections(gradeId?)` - Get sections, optionally filtered by grade
  - `getSubjects()` - Get all subjects
  - `getClassrooms(gradeId?)` - Get classrooms, optionally filtered by grade
  - Types: `Grade`, `Section`, `Subject`, `Classroom`

- **`attendance.ts`** - Attendance records and marking
  - `getAttendanceRecords(date?, sectionId?, page, limit)` - Get paginated attendance records
  - `getAttendanceStats(date?)` - Get attendance statistics
  - `markAttendance(data)` - Mark student attendance
  - Types: `AttendanceRecord`, `AttendanceRecordsResponse`, `AttendanceStats`

- **`conduct.ts`** - Discipline and conduct records
  - `getConductRecords(page, limit, status?)` - Get paginated conduct records
  - `getConductStats()` - Get conduct statistics overview
  - `createConductRecord(data)` - Create a new conduct record
  - `resolveConductRecord(id, resolution)` - Resolve a conduct record
  - Types: `ConductRecord`, `ConductRecordsResponse`, `ConductStats`

### Students

- **`students.ts`** - Student management and statistics
  - `getStudents(page, limit, status?)` - Get paginated student list
  - `getStudentStats()` - Get student population statistics
  - `getStudent(id)` - Get individual student details
  - Types: `Student`, `StudentsResponse`, `StudentStats`

### Finance

- **`finance.ts`** - Invoices and payment tracking
  - `getInvoices(page, limit, status?)` - Get paginated invoices
  - `getInvoicesSummary()` - Get finance statistics summary
  - Types: `Invoice`, `InvoicesResponse`, `FinanceStats`

## React Hooks

Each API client has a corresponding React hook for easy use in components:

- **`useDashboardStats()`** - Dashboard statistics
- **`useAcademicsStats()`** - Attendance, conduct, and student stats
- **`useAcademicsConfig()`** - Grades, sections, subjects, classrooms (parallel fetching)
- **`useAttendance(date?, sectionId?, page, limit)`** - Attendance records
- **`useConductRecords(page, limit, status?)`** - Conduct records
- **`useStudents(page, limit, status?)`** - Student list
- **`useFinance.ts`** (React Query) - `useAllInvoices()`, `useInvoicesSummary()`, `usePendingSubmissions()`,
  `usePendingPromises()`, `useExpiringSoonPromises()`, plus mutations for posting/editing/archiving/deleting
  fee items and reviewing submissions/promises

## Hook Usage Pattern

All hooks follow the same pattern:

```typescript
const { data, isLoading, error } = useHookName();

// For hooks with multiple data types:
const { attendance, conduct, students, isLoading, error } = useAcademicsStats();
```

## Loading and Error Handling

All hooks provide:
- `isLoading: boolean` - True while fetching
- `error: string | null` - Error message if fetch fails
- `data` - The API response (null while loading)

## Authentication

All requests automatically include Bearer token from httpOnly cookies via the `/api/auth/token` route handler. Token refreshing is handled automatically on 401 responses.

## Adding New API Clients

1. Create a new file in `lib/` (e.g., `myfeature.ts`)
2. Define TypeScript interfaces for the API response
3. Export async functions that call `api.get()`, `api.post()`, etc.
4. Create a corresponding hook in `hooks/` using the same pattern

Example:
```typescript
// src/lib/myfeature.ts
export async function getMyData(): Promise<MyDataType> {
  const response = await api.get<MyDataType>('/endpoint');
  return response.data;
}

// src/hooks/useMyData.ts
export function useMyData() {
  const [state, setState] = useState({ data: null, isLoading: true, error: null });
  // ... fetch in useEffect, update state
  return state;
}
```
