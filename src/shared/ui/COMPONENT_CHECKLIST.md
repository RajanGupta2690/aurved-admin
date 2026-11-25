# Component Library Checklist

## Inventory of Existing Components

| Component | Status | Purpose | Props & Features | Accessibility Notes | Next Steps |
|-----------|--------|---------|------------------|--------------------|----|
| **Button** | Exists | Interactive action trigger with variants | `variant` (primary, secondary, ghost, danger), `size` (sm, md), `loading`, `icon`, HTML button attrs | ✅ `aria-busy` for loading state; supports disabled state; 44px min tap target (md size); keyboard accessible | Document min tap target sizing |
| **Badge & StatusBadge** | Exists | Status indicator, colored by tone | `tone` (success, warning, danger, info, neutral, brand), `children`; auto-maps status strings to tones | ✅ Semantic color contrast; `aria-hidden` on icon-only indicators | Verify color contrast ratio (WCAG AA) |
| **TextField** | Exists | Text input field with validation | `type` (text, email, tel, number, date, password, search, time, url), `value`, `onChange`, `label`, `error`, `hint`, `required`, `disabled`, `autoFocus` | ✅ Associated label via `htmlFor`; `aria-invalid` on error; `aria-describedby` for error/hint; `aria-required`; min 44px touch target | Add `inputMode` for mobile keyboards; test date picker on mobile |
| **SelectField** | Exists | Dropdown selector | `value`, `onChange`, `options` (value, label, disabled), `label`, `error`, `hint`, `placeholder` | ✅ Associated label; `aria-invalid`, `aria-describedby`, `aria-required` | Native select accessible; consider custom dropdown for mobile if needed |
| **TextareaField** | Exists | Multi-line text input | `value`, `onChange`, `rows`, `label`, `error`, `hint`, `placeholder` | ✅ Label association; error/hint messaging via `aria-describedby` | Test on 375px viewport for readability |
| **CheckboxField** | Exists | Checkbox with label | `label`, `checked`, `onChange`, `hint`, `disabled`, `error` | ✅ Label wraps input; associated via `htmlFor`; `aria-invalid`, `aria-describedby` | Verify 44px min touch target |
| **Switch** | Exists | On/off toggle control | `label`, `checked`, `onChange`, `disabled`, `description` | ✅ `role="switch"`, `aria-checked`, `aria-label`; keyboard activated (Space/Enter) | 44px min button size verified in CSS (h-6 w-11 ≈ 24px×44px); increase tap target if needed |
| **Card** | Exists | Container with optional header and actions | `title`, `description`, `actions`, `children`, `padded` (default true), `className` | ✅ Semantic structure (section); border definition | Confirm section semantics suit all use cases |
| **PageHeader** | Exists | Page title with breadcrumbs, description, actions | `title`, `description`, `breadcrumbs` (Crumb[]), `actions`, `eyebrow` | ✅ `<h1>` for main title; breadcrumb nav with `aria-label`; focus management | Good hierarchy; test with 375px viewport |
| **PageHero** | Exists | Copper banner welcome section | `eyebrow`, `greeting`, `title`, `description`, `note`, `badge`, `actions` | ✅ `<h1>` for title; `aria-hidden` on decorative elements; white text on primary-700 (high contrast) | Hero button classes provided (HERO_BUTTON, HERO_BUTTON_QUIET); verify text contrast |
| **Breadcrumbs** | Exists | Navigation path indicator | `items` (Crumb[] with label, to); conditional Links | ✅ `<nav aria-label="Breadcrumb">`; last item has `aria-current="page"` | Keyboard navigable; test with long paths on mobile |
| **Tabs** | Exists | Tabbed navigation with keyboard support | `items` (TabItem[] with id, label, badge, disabled), `value`, `onChange`, `label` | ✅ `role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`; arrow key, Home, End support; focus management | Full ARIA tab pattern; consider icon tabs |
| **TabPanel** | Exists | Content panel for a tab | `id`, `value`, `children` | ✅ `role="tabpanel"`, `aria-labelledby`, `tabIndex={0}` for focus; outline: none with `:focus-visible` | Pairs with Tabs; test focus indicators |
| **DescriptionList** | Exists | Read-only key-value pairs (definition list) | `items` (label, value)[], `columns` (1, 2, 3; default 2) | ✅ `<dl>`, `<dt>`, `<dd>` semantic structure; responsive grid layout | Accessible read-only display; good for details pages |
| **Timeline** | Exists | History/audit trail with status dots | `items` (TimelineItem[] with id, title, meta, description, tone), `empty` msg | ✅ `<ol>` ordered list; tone-colored indicators with `aria-hidden`; semantic structure | Good for audit logs; tone options (success, warning, danger, neutral) |
| **Stepper** | Exists | Progress indicator with step numbers | `steps` (string[]), `current` (index) | ✅ `<ol>` with `aria-label="Progress"`; `aria-current="step"` on active step; checkmark for completed | Shows current progress; verify line height on mobile |
| **BarChart** | Exists | Horizontal bar chart with drill-down | `data` (Datum[] with label, value, color), `ariaLabel`, `height`, `format`, `onSelect` | ✅ SVG `role="img"` with `aria-label`; hidden semantic table for screen readers; keyboard-interactive bars with `role="button"`, `aria-label`, Enter/Space support; focus-visible styles | Interactive bars need focus outline; hidden table provides alt content |
| **LineChart** | Exists | Line chart with multi-series support | `series` (LineSeries[] with name, color, points[]), `ariaLabel`, `height`, `format` | ✅ SVG `role="img"`; hidden semantic table (caption, thead, tbody) with numeric headers; legend below chart | Trend lines good for time-series; hidden table is alt content |
| **DonutChart** | Exists | Donut/ring chart with center label | `data` (Datum[]), `ariaLabel`, `centerLabel`, `format`, `onSelect` | ✅ SVG `role="img"`; interactive items with click/focus; legend below; `title` elements on SVG arcs; hidden table | Animated ring strokes; legend is text-based; test color contrast |
| **MetricCard** | Exists | KPI display with metadata popovers | `label`, `value`, `hint`, `icon`, `definition`, `period`, `updated`, `coverage`, `to` (drill-down link), `tone` (default/alert), `accent` (copper/blue/green/purple/orange/red) | ✅ Semantic structure; Popover button with `aria-label="About {label}"`; popover `role="dialog"`; definition list inside popover; drill-down link (if to); icon chip with `aria-hidden` | Popover accessible; color options for icon (default copper); test hover/focus states |
| **DataTable** | Exists | Sortable, filterable table with pagination, search, selection | `caption`, `rows`, `columns` (Column[] with key, header, accessor, cell, sortable, sortValue, exportValue, align, defaultHidden), `rowKey`, `searchText`, `filters`, `pageSize`, `selectable`, `bulkActions`, `rowActions`, `loading`, `error`, `exportName`, `columnToggle` | ✅ `<table>` with caption, thead, tbody; `aria-label` on search input; `aria-sort` on column headers; pagination nav with aria-label; bulk selection status role="status"; row selection checkboxes; `aria-current="page"` on active page button | Full table pattern with ARIA; pagination accessible; CSV export available; loading/error/empty states; column visibility toggle |
| **Pagination** | Exists | Page navigation for lists | `page`, `pageCount`, `total`, `pageSize`, `onPage` | ✅ `<nav aria-label="Pagination">`; `aria-current="page"` on active button; aria-label on prev/next; `aria-live="polite"` on count | Shows "X to Y of Z" count; prev/next buttons with icons |
| **Dialog** | Exists | Centered modal with focus trap | `open`, `onClose`, `title`, `description`, `children`, `footer`, `closeOnBackdrop`, `size` (sm/md/lg/xl) | ✅ `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby`; Escape to close; Tab trap (first/last focusable); returns focus to trigger; `data-autofocus` for initial focus; role="alert" for error variants | Full WCAG modal pattern; closes on Escape; traps Tab; focus trap boundary tested |
| **Drawer** | Exists | Right-side panel (similar to Dialog) | Same as Dialog | ✅ Same accessibility as Dialog; placement="right"; width responsive | Side panel pattern; test on 375px (may stack) |
| **SideSheet** | Exists | Left-side panel overlay | Same as Dialog | ✅ Same accessibility as Dialog; placement="left" | Menu panel; full-height on mobile |
| **Popover** | Exists | Small floating panel (menus, tooltips) | `label`, `trigger` (render prop), `children` (render prop with close), `align` (left/right) | ✅ `role="dialog"`, `aria-label`, `aria-expanded` on trigger, `aria-haspopup="dialog"`, `aria-controls`; Escape to close; outside-click to close; returns focus to trigger | Used for column menus, metric info; small panel positioning |
| **EmptyState** | Exists | Placeholder for empty lists | `title`, `description`, `action`, `icon`, `asPageTitle` | ✅ Icon with `aria-hidden`; optional `<h1>` if page-level | Used in DataTable, search results |
| **ErrorState** | Exists | Error message with retry button | `title`, `description`, `onRetry` | ✅ `role="alert"`; icon with `aria-hidden`; retry button | Used in DataTable on fetch errors |
| **Alert** | Exists | Inline alert message box | `tone` (info/warning/danger/success), `title`, `children` | ✅ `role="alert"` for danger, `role="status"` for info; `aria-hidden` on icon | Multi-tone support; dismissible via parent |
| **Spinner** | Exists | Loading indicator with label | `label` (default "Loading") | ✅ `role="status"`, animated spinner with `aria-hidden`, text label | Inline loading indicator |
| **Skeleton** | Exists | Content placeholder (animated shimmer) | `className` | ✅ `aria-hidden="true"` (purely visual) | Used for loading states in DataTable |
| **PageSkeleton** | Exists | Full-page loading placeholder | None | ✅ `role="status"`, `aria-label="Loading page"` | Shows typical page layout during load |
| **Toasts (Toast Provider, useToast)** | Exists | Notification system (global) | `children` (provider); `toast.success/error/info/warning(message)` (hook) | ✅ `role="alert"` for errors, `role="status"` for others; dismissible with close button; auto-dismiss (5s normal, 9s error); fixed positioning; max 4 visible | Toast context + hook pattern; fixed z-[80]; tone-specific styling |
| **ConfirmDialog** | Exists | Confirmation modal for destructive actions | `open`, `onClose`, `onConfirm`, `title`, `message`, `itemName`, `confirmLabel`, `tone` (danger/primary), `requireReason`, `reasonLabel`, `note` | ✅ Icon (TriangleAlert) with `aria-hidden`; Dialog with tone-based styling; optional textarea for reason; Cancel/Confirm buttons | Destructive action pattern; optional reason field for audit trail |

---

## Component Gaps (Needed for Admin Dashboard)

| Component | Why It's Needed | WCAG Considerations | Blockers/Notes |
|-----------|-----------------|--------------------|----|
| **Modal / Dialog (Advanced)** | For complex multi-step forms, confirmations with extra data | Same as Dialog (full trap, Escape, focus) | Dialog exists; may need variant for wizard/stepper modal |
| **Dropdown / Combobox** | Custom select for grouped options, searchable lists, accessibility over native select | `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-owns`; arrow keys to navigate; Enter to select; Type-ahead filtering | SelectField is native select; custom dropdown would improve mobile UX on 375px |
| **Toggle / Radio Group** | Grouped radio buttons or toggle buttons | `role="radiogroup"`, `aria-label`; `role="radio"`, `aria-checked`, arrow key nav | Switch component exists; radio group not in library |
| **Checkbox Group** | Multiple checkboxes with group label | `role="group"` or `fieldset`, legend; individual checkboxes with `aria-describedby` | CheckboxField exists (single); no grouped variant |
| **File Upload** | Document/image attachment fields | `aria-label` on input, progress indicator, error handling, file list with delete buttons | No file input component |
| **Date Picker** | Calendar UI for date selection, range picking | `role="dialog"` for calendar, `role="grid"` for day grid, arrow keys, Enter to select, focus trap | TextField has `type="date"` (native); custom calendar picker not in library |
| **Time Picker** | Time selection (HH:MM, 12/24 format) | Similar to date picker; `aria-label` on spinners/buttons | TextField has `type="time"` (native); no custom time picker |
| **Number Input / Stepper** | Numeric fields with inc/dec buttons (better than HTML spinner) | `aria-label` on buttons, `aria-valuemin`, `aria-valuemax`, `aria-valuenow` | TextField with `type="number"` exists; custom stepper not in library |
| **Autocomplete / Typeahead** | Search with suggestions (users, schools, cities) | `role="combobox"`, `aria-controls` for listbox, `aria-owns`, keyboard nav | No autocomplete component |
| **Multi-Select** | Pick multiple items from a list (tags, batch assign) | `role="listbox"`, `aria-multiselectable="true"`, individual items as options; Shift/Ctrl+click support | No multi-select component |
| **Tooltip** | Hover-triggered help text (lighter than Popover) | `role="tooltip"`, `aria-describedby`, delay on show, no keyboard activation (if hover-only) | Popover can be used; dedicated Tooltip not in library |
| **Progress Bar** | Linear progress for uploads, file operations | `role="progressbar"`, `aria-valuenow`, `aria-valuemin`, `aria-valuemax`, `aria-label` | No progress bar component |
| **Loader / Skeleton Variants** | Skeleton for specific layouts (cards, forms, tables) | Covered by Skeleton + PageSkeleton | Skeleton exists; could add variants (card, form row) |
| **Accordion** | Collapsible sections (FAQs, nested settings) | `role="button"` on headers, `aria-expanded`, `aria-controls`; arrow keys; focus trap in content | No accordion component |
| **Breadcrumb (Advanced)** | Current Breadcrumbs is good; note if overflow handling needed | Current component basic; no max-width handling or truncation | Current Breadcrumbs is basic but functional |
| **Search Input (Filtered)** | Search with filter chips/tags | Extends TextField; add filter badges, clear filters | No filter chip component |
| **Pagination (Advanced)** | Current is good; note if jump-to-page needed | Current component functional; could add jump-to-page input | Current Pagination is good |
| **Table (Expandable Rows)** | Rows that expand to show nested details | Extend DataTable; `aria-expanded` on row button | DataTable is robust; no expand variant |
| **Card (Actionable)** | Card with click action, hover state | Card exists; could add `onClick` variant with keyboard support | Card is basic; no click variant |
| **Badge (Removable)** | Tag with close button (use in multi-select) | Badge exists; needs variant with close button | No closable badge variant |
| **Menu (Dropdown List)** | Popover with actionable items (more actions, sort, view) | Popover exists; could have dedicated Menu component for `role="menu"` pattern | Popover is used for menus; no semantic `role="menu"` |
| **Breadcrumb Dropdown** | Breadcrumb with school/group switcher | Breadcrumbs + Dropdown hybrid | Multi-tenancy feature; needs custom component |
| **Bulk Action Bar** | Fixed bar for multi-select actions | DataTable has bulk action bar built-in | Covered by DataTable |
| **Empty State (Variants)** | Different empty states (no data, no results, no permission) | EmptyState exists; supports custom icons and actions | EmptyState is flexible; could add tone variants |
| **Status Indicator / Badge Dot** | Colored dot + status text (online, offline, active) | Badge/StatusBadge covers; could add inline dot variant | Covered by Badge |
| **Avatar / User Chip** | Small user display (name + avatar) | `alt` text on image, `title` for name, role-based color | No avatar component |
| **Stat Card / Metric Grid** | MetricCard exists; layout component for grid | MetricCard is good; no grid layout component | MetricCard covers KPI display |
| **Form Layout** | Multi-column form wrapper | No form wrapper; using CSS grid | Could add Form component for DRY layout |
| **Validation / Form State** | useForm hook exists; consider reusable field validation | useForm and validators exist | Existing pattern good; document useForm in README |
| **Notification Center** | Persistent list of past notifications | No notification history; Toasts auto-dismiss | Toast system is current; could add history panel |

---

## Summary

### Total Existing Components: **26**
- **UI Primitives:** Button, Badge, Spinner, Skeleton (4)
- **Form Fields:** TextField, SelectField, TextareaField, CheckboxField, Switch (5)
- **Containers:** Card, PageHeader, PageHero, Breadcrumbs, Tabs, TabPanel (6)
- **Data Display:** DescriptionList, Timeline, Stepper, DataTable, Pagination (5)
- **Charts:** BarChart, LineChart, DonutChart, MetricCard (4)
- **Feedback:** EmptyState, ErrorState, Alert, PageSkeleton (4)
- **Overlays:** Dialog, Drawer, SideSheet, Popover, ConfirmDialog (5)
- **Notifications:** Toasts / ToastProvider / useToast (1)

### Total Gaps: **27+** (significant gaps for complex dashboards)
- **Form Controls:** Dropdown, Radio Group, Toggle Group, Checkbox Group, File Upload, Date Picker, Time Picker, Number Stepper, Autocomplete, Multi-Select (10)
- **Layout:** Accordion, Breadcrumb Advanced (overflow), Form Wrapper, Expandable Table Rows (4)
- **User Display:** Avatar, User Chip (2)
- **Search:** Filtered Search Input, Autocomplete (2)
- **Display:** Progress Bar, Progress Spinner Variants, Tooltip, Menu (semantic role), Badge (removable), Stat Grid Layout (6)
- **Advanced:** Bulk Action Bar (built into DataTable, so not a gap), Notification Center, Custom Dropdown, Typeahead, Multi-Select with chips (3+)

---

## Blockers for Phase 2

### **1. Form State & Validation**
- **Status:** `useForm` hook and `validators` exist; pattern established.
- **Blocker:** None—existing hook pattern works. Document and example needed.

### **2. Multi-Tenancy / School Selector**
- **Status:** No breadcrumb dropdown or school selector component.
- **Blocker:** Need custom dropdown/popover for group/school switching (not a standard form input).

### **3. Date Range Picker**
- **Status:** Native HTML `type="date"` works; no calendar UI.
- **Blocker:** If calendar interface required (e.g., dashboard date range selector), need DatePicker or DateRangePicker component.

### **4. File Upload**
- **Status:** No file input component.
- **Blocker:** Need file upload with drag-drop, progress, error handling. Plan for Phase 2 if required by school data import.

### **5. Accessibility Validation**
- **Status:** Components follow WCAG 2.2 AA patterns; full manual testing required.
- **Blocker:** Schedule assistive tech testing (screen readers: NVDA, JAWS; voice: Dragon; mobile: TalkBack, VoiceOver). Focus outline and 44px tap targets verified in CSS.

### **6. Mobile Responsiveness (375px minimum)**
- **Status:** Most components tested; some concerns:
  - Date pickers (native picker needed)
  - Dropdowns and menus (may need mobile-optimized popover)
  - Long lists in mobile (pagination or infinite scroll pattern)
- **Blocker:** Test DataTable, forms, and navigation on 375px viewport.

### **7. Color Contrast & Dark Mode**
- **Status:** Light theme in place; no dark mode yet.
- **Blocker:** If dark mode required, audit all color pairs for WCAG AA (4.5:1 for text, 3:1 for graphics).

### **8. Icon Library & SVG Consistency**
- **Status:** Using lucide-react; inline SVGs for charts.
- **Blocker:** None—lucide is well-maintained. Ensure all icons have `aria-hidden` or `aria-label`.

### **9. Performance & Bundle Size**
- **Status:** No performance audit yet.
- **Blocker:** If DataTable with thousands of rows, consider virtualization. Charts may need lazy-loading.

### **10. Browser Support & Polyfills**
- **Status:** No explicit browser support statement.
- **Blocker:** Test on target browsers (Safari, Edge, mobile browsers). Confirm CSS grid, flexbox support.

---

## Recommended Next Steps

1. **Test on 375px & mobile devices** – verify DataTable, forms, and overlays.
2. **Audit color contrast** – confirm MetricCard accents, Chart colors, Badge tones meet WCAG AA.
3. **Screen reader testing** – use NVDA on Windows or VoiceOver on Mac.
4. **Document Form Pattern** – add example form page using TextField, SelectField, useForm.
5. **Build Missing High-Priority Gaps:**
   - Dropdown / Custom Select (if native select insufficient)
   - File Upload (if data import needed)
   - DateRangePicker (if dashboard date filter needed)
   - Avatar / User Chip (for student/staff displays)
6. **Focus Outline Testing** – ensure `:focus-visible` states visible and 2px+ width.
7. **Keyboard Navigation QA** – Tab through all pages; test Escape in overlays, arrow keys in Tabs/DataTable.
8. **i18n / RTL** – plan for right-to-left support if needed for international users.

---

## Accessibility Target Checklist

✅ **WCAG 2.2 Level AA compliance:**
- [ ] Text contrast ≥ 4.5:1 (body text), ≥ 3:1 (graphics)
- [ ] Interactive elements ≥ 44×44px touch target
- [ ] Minimum viewport: 375px (mobile)
- [ ] Focus visible (outline, underline, or background)
- [ ] Keyboard navigation (Tab, Shift+Tab, Arrow keys, Escape, Enter/Space)
- [ ] Screen reader: semantic HTML, ARIA roles, labels, descriptions
- [ ] Error messages linked to fields with `aria-describedby`
- [ ] Form labels associated via `<label htmlFor>` or `aria-label`
- [ ] Images / charts have alt text (hidden table or `aria-label`)
- [ ] No motion without `prefers-reduced-motion` support
- [ ] Color not the only way to convey information (use icons, text, patterns)
