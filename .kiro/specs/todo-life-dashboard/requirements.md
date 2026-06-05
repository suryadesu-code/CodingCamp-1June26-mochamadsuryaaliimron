# Requirements Document

## Introduction

The To-Do List Life Dashboard is a browser-based homepage dashboard built with HTML, CSS, and vanilla JavaScript. It provides users with a single-page personal productivity hub that displays the current time and date, a to-do list, a focus (Pomodoro-style) timer, and a collection of quick-access links to favorite websites. All data is persisted using the browser's Local Storage API with no backend required.

---

## Glossary

- **Dashboard**: The single-page web application that hosts all widgets.
- **Task**: A to-do item with a description and a completion status.
- **Task_List**: The collection of all tasks displayed in the to-do widget.
- **Focus_Timer**: A countdown timer widget used to time focused work or break sessions.
- **Quick_Link**: A user-defined shortcut containing a label and a URL displayed in the links widget.
- **Local_Storage**: The browser's built-in client-side key-value storage API.
- **Clock**: The widget that displays the current local time and date.
- **Widget**: A self-contained UI section within the Dashboard.

---

## Requirements

### Requirement 1: Clock and Date Display

**User Story:** As a user, I want to see the current time and date at a glance, so that I can stay oriented throughout my day without switching tabs.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Clock SHALL display the current local time in HH:MM:SS 24-hour format using the browser's system timezone as the time source.
2. WHILE the Dashboard is open, THE Clock SHALL update both the displayed time and date every second to reflect the current system time, including midnight date rollovers.
3. WHEN the Dashboard loads, THE Clock SHALL display the current day of the week, day, month, and year (e.g., "Monday, 2 June 2025").

---

### Requirement 2: To-Do List Management

**User Story:** As a user, I want to add, complete, and delete tasks in a to-do list, so that I can track what I need to accomplish during the day.

#### Acceptance Criteria

1. WHEN a user submits a non-empty task description of 500 characters or fewer, THE Task_List SHALL add a new task and display it within 500 ms.
2. WHEN a user submits a task description composed entirely of whitespace characters, THE Task_List SHALL reject the submission and leave the Task_List unchanged.
3. WHEN a task is added, THE Task_List SHALL persist the task to Local_Storage within 500 ms.
4. WHEN a user marks a task as complete, THE Task_List SHALL toggle the task's completion status and apply a CSS class (e.g., `task--completed`) that visually distinguishes the completed task from incomplete ones (e.g., strikethrough text, reduced opacity).
5. WHEN a user deletes a task, THE Task_List SHALL remove the task from the list and update Local_Storage within 500 ms.
6. WHEN the Dashboard loads, THE Task_List SHALL restore all previously saved tasks from Local_Storage and display them in their last-known completion state.
7. IF Local_Storage contains no saved tasks, THEN THE Task_List SHALL display an empty state message prompting the user to add a task.
8. WHEN a user submits a task description exceeding 500 characters, THE Task_List SHALL reject the submission, leave the Task_List unchanged, and display an inline error message indicating the character limit.
9. IF Local_Storage data for Tasks is malformed or unparseable, THEN THE Task_List SHALL discard the corrupted data, initialize with an empty Task_List, and log an error to the browser console before rendering.

---

### Requirement 3: Focus Timer

**User Story:** As a user, I want a countdown timer I can start, pause, and reset, so that I can time focused work sessions and take structured breaks.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Focus_Timer SHALL display a default countdown duration of 25 minutes (25:00).
2. WHEN a user starts the Focus_Timer, THE Focus_Timer SHALL count down in one-second intervals and update the displayed time.
3. WHEN a user pauses the Focus_Timer, THE Focus_Timer SHALL stop the countdown and preserve the remaining time.
4. WHEN a user resumes the Focus_Timer after pausing, THE Focus_Timer SHALL continue the countdown from the preserved remaining time.
5. WHEN a user resets the Focus_Timer, THE Focus_Timer SHALL stop any active countdown and return the display to the default duration (or custom duration if one was set).
6. WHEN the Focus_Timer countdown reaches zero, THE Focus_Timer SHALL stop automatically, display 00:00, re-enable the start and reset controls, and show a visual indicator (e.g., a highlighted message). An audio alert MAY additionally be played if the browser permits autoplay.
7. WHERE a user wants a custom session length, THE Focus_Timer SHALL allow the user to set a custom countdown duration between 1 and 90 minutes (inclusive) before starting; IF the user enters a value outside this range or a non-numeric value, THE Focus_Timer SHALL reject the input and retain the previous duration.
8. IF a user attempts to start an already-running Focus_Timer, pause an already-stopped timer, or resume a timer that is not paused, THEN THE Focus_Timer SHALL ignore the action and remain in its current state.

---

### Requirement 4: Quick Links Management

**User Story:** As a user, I want to save and access quick links to my favorite websites, so that I can navigate to frequently visited pages directly from the dashboard.

#### Acceptance Criteria

1. WHEN a user submits a Quick_Link with a valid label (1–50 characters, non-empty after trimming) and a valid URL (well-formed, using http or https scheme), THE Dashboard SHALL add the Quick_Link to the links widget and display it within 100 milliseconds.
2. IF a user submits a Quick_Link with an empty label or an empty URL, THEN THE Dashboard SHALL reject the submission and leave the links widget unchanged.
3. IF a user submits a Quick_Link with a URL that is not a well-formed http or https URL, THEN THE Dashboard SHALL reject the submission, leave the links widget unchanged, and display an inline error indicating the URL format is invalid.
4. WHEN a Quick_Link is added, THE Dashboard SHALL persist the Quick_Link to Local_Storage within 100 milliseconds.
5. WHEN a user clicks a Quick_Link, THE Dashboard SHALL open the associated URL in a new browser tab; IF the URL scheme is not http or https, THE Dashboard SHALL not navigate.
6. WHEN a user deletes a Quick_Link, THE Dashboard SHALL remove it from the links widget and update Local_Storage within 100 milliseconds.
7. WHEN the Dashboard loads, THE Dashboard SHALL restore all previously saved Quick_Links from Local_Storage and display them.
8. IF Local_Storage contains no saved Quick_Links, THEN THE Dashboard SHALL display a placeholder prompting the user to add a link.
9. WHEN the total number of saved Quick_Links reaches 50, THE Dashboard SHALL disable the add Quick_Link control and display a message indicating the maximum limit has been reached.
10. IF Local_Storage data for Quick_Links is malformed or unparseable, THEN THE Dashboard SHALL discard the corrupted data, initialize with an empty Quick_Links list, and log an error to the browser console.

---

### Requirement 5: Data Persistence

**User Story:** As a user, I want my tasks and quick links to be saved automatically, so that my data is still available when I reopen the dashboard.

#### Acceptance Criteria

1. WHEN any Task is created, updated, or deleted, THE Dashboard SHALL write the full current Task_List state to Local_Storage.
2. WHEN any Quick_Link is created or deleted, THE Dashboard SHALL write the full current Quick_Links state to Local_Storage.
3. WHEN the Dashboard loads, THE Dashboard SHALL read from Local_Storage and restore all saved Tasks and Quick_Links such that the restored Tasks and Quick_Links are visible in their respective widgets before any user interaction.
4. IF Local_Storage data for Tasks is malformed or unparseable, THEN THE Dashboard SHALL log an error to the browser console and initialize with an empty Task_List before rendering.
5. IF Local_Storage data for Quick_Links is malformed or unparseable, THEN THE Dashboard SHALL log an error to the browser console and initialize with an empty Quick_Links list before rendering.
6. IF Local_Storage contains no prior data for Tasks or Quick_Links, THEN THE Dashboard SHALL initialize with an empty Task_List and an empty Quick_Links list without logging an error.

---

### Requirement 6: Responsive Layout and Visual Design

**User Story:** As a user, I want the dashboard to be visually clean and readable on different screen sizes, so that I can use it comfortably on my desktop or laptop.

#### Acceptance Criteria

1. THE Dashboard SHALL arrange widgets in a grid or column layout that responds to viewport widths of at least 768px; on viewports narrower than 768px, widgets SHALL stack vertically in a single column.
2. THE Dashboard SHALL use body text with a font size of at least 14px and heading text with a font size at least 20% larger than body text, maintaining this scale across all widgets.
3. WHEN the Dashboard loads, THE Dashboard SHALL render all widgets within a single viewport height of at least 600px on a 1280px-wide screen without requiring vertical scrolling.
4. THE Dashboard SHALL assign each Widget a visually distinct background color or border such that no two adjacent widgets share the same background color, ensuring clear visual separation.
