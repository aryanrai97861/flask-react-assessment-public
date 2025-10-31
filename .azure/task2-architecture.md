# Task #2 Frontend Architecture

## Component Hierarchy

```
TaskList (pages/tasks/index.tsx)
│
├── State Management
│   ├── tasks[] - Array of Task objects
│   ├── isLoading - Loading state for initial fetch
│   ├── isDeleting - Loading state for delete operation
│   ├── showForm - Toggle between list and form view
│   ├── editingTask - Task being edited (or undefined for create)
│   ├── showDeleteConfirm - Toggle delete confirmation modal
│   ├── taskToDelete - Task selected for deletion
│   ├── currentPage - Current pagination page
│   └── totalPages - Total available pages
│
├── Data Flow
│   ├── loadTasks() - Fetch tasks from API
│   ├── handleCreate() - Open form in create mode
│   ├── handleEdit(task) - Open form in edit mode
│   ├── handleDeleteClick(task) - Show delete confirmation
│   ├── handleDeleteConfirm() - Execute delete API call
│   ├── handleFormSuccess() - Close form and refresh list
│   ├── handleFormCancel() - Close form without changes
│   └── handlePageChange(page) - Navigate pagination
│
└── Rendered Components
    ├── TaskForm (conditional - when showForm=true)
    │   └── Used for both Create and Edit operations
    │
    └── Task List View (conditional - when showForm=false)
        ├── Header (H2 + Create Button)
        ├── Loading Spinner (conditional - when isLoading=true)
        ├── Empty State (conditional - when tasks.length=0)
        ├── Task Table (conditional - when tasks exist)
        │   ├── Table Headers (Title, Description, Status, Actions)
        │   └── Task Rows
        │       ├── Task Data (title, description)
        │       ├── Status Badge (always "Active" for now)
        │       └── Action Buttons
        │           ├── Edit Button → handleEdit()
        │           └── Delete Button → handleDeleteClick()
        ├── Pagination (conditional - when totalPages > 1)
        │   ├── Previous Button
        │   ├── Page Indicator
        │   └── Next Button
        └── Delete Confirmation Modal (conditional - when showDeleteConfirm=true)
            ├── Confirmation Message
            ├── Cancel Button
            └── Delete Button → handleDeleteConfirm()
```

## TaskForm Component

```
TaskForm (pages/tasks/task-form.tsx)
│
├── Props
│   ├── task?: Task - Optional task for edit mode
│   ├── onSuccess: () => void - Callback after successful submit
│   └── onCancel: () => void - Callback when user cancels
│
├── State
│   ├── values: { title, description } - Form field values
│   ├── errors: { title?, description? } - Validation errors
│   └── isLoading - Submit loading state
│
├── Logic
│   ├── validate() - Check required fields
│   ├── handleSubmit() - Create or update task
│   │   ├── Validate inputs
│   │   ├── Check authentication
│   │   ├── Call API (createTask or updateTask)
│   │   ├── Show success toast
│   │   └── Trigger onSuccess()
│   └── handleChange() - Update field values and clear errors
│
└── UI
    ├── Form Header (H2 - "Create" or "Edit")
    ├── Title Field (FormControl + Input)
    ├── Description Field (FormControl + textarea)
    └── Action Buttons
        ├── Submit Button (shows loading state)
        └── Cancel Button
```

## Data Flow Diagram

```
User Action → Component Handler → Service Layer → Backend API
                    ↓                                    ↓
              Update State ← ← ← ← ← ← ← ← ← ← API Response
                    ↓
              Re-render UI
                    ↓
         Show Toast Notification
```

### Example: Create Task Flow
```
1. User clicks "Create Task" button
   → TaskList.handleCreate()
   → setShowForm(true), setEditingTask(undefined)

2. TaskList renders TaskForm component
   → TaskForm shows empty form (create mode)

3. User fills in title & description
   → TaskForm.handleChange() updates values state

4. User clicks "Create Task" submit button
   → TaskForm.handleSubmit()
   → Validates inputs
   → getAccessTokenFromStorage()
   → TaskService.createTask(token, {title, description})
   → Backend API: POST /api/tasks
   → API returns success
   → toast.success("Task created!")
   → onSuccess() callback
   → TaskList.handleFormSuccess()
   → setShowForm(false)
   → loadTasks() - refresh list
   → New task appears in table
```

## Service Layer Integration

```
TaskService (services/task.service.ts)
│
├── Extends: APIService
│   └── Provides base HTTP client with axios
│
├── Methods
│   ├── getTasks(token, params?)
│   │   → GET /api/tasks?page=X&size=Y
│   │   → Returns: ApiResponse<PaginatedTasksResponse>
│   │
│   ├── getTask(token, taskId)
│   │   → GET /api/tasks/:taskId
│   │   → Returns: ApiResponse<Task>
│   │
│   ├── createTask(token, payload)
│   │   → POST /api/tasks
│   │   → Body: {title, description}
│   │   → Returns: ApiResponse<Task>
│   │
│   ├── updateTask(token, taskId, payload)
│   │   → PATCH /api/tasks/:taskId
│   │   → Body: {title, description}
│   │   → Returns: ApiResponse<Task>
│   │
│   └── deleteTask(token, taskId)
│       → DELETE /api/tasks/:taskId
│       → Returns: ApiResponse<void>
│
└── Authentication
    └── All requests include AccessToken in Authorization header
```

## Type System

```typescript
// Domain Model
class Task {
  id: string;
  accountId: string;
  title: string;
  description: string;
}

// API Payloads
interface CreateTaskPayload {
  title: string;
  description: string;
}

interface UpdateTaskPayload {
  title: string;
  description: string;
}

// Pagination
interface PaginationParams {
  page?: number;
  size?: number;
}

interface PaginatedTasksResponse {
  items: Task[];
  pagination_params: {
    page: number;
    size: number;
    offset: number;
  };
  total_count: number;
  total_pages: number;
}
```

## Routing Integration

```
App Routes (routes/protected.tsx)
│
├── / (Dashboard)
├── /tasks (TaskList) ← NEW
└── * (NotFound)

Navigation:
- Sidebar "Tasks" menu → routes.TASKS ('/tasks')
- Direct URL navigation
- Programmatic navigation via router
```

## UI Component Reuse

Leverages existing design system components:
- `Button` - Primary/Secondary/Tertiary variants
- `FormControl` - Form field wrapper with labels and errors
- `Input` - Text input field
- `H2` - Page heading
- `Spinner` - Loading indicator

Styling approach:
- TailwindCSS utility classes
- Consistent with existing pages
- Responsive design patterns
- Dark mode support (via Tailwind dark: modifier)
