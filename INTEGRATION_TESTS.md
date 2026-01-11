# Integration Test Checklist

This checklist helps you manually verify all features of the Todo App.

## Prerequisites

- [ ] Live Server is running
- [ ] Browser is open (Microsoft Edge recommended)
- [ ] Browser console is open (F12)
- [ ] No console errors on load

---

## 1. Initial Load & UI

- [ ] App loads successfully
- [ ] "My Todo App" title is visible
- [ ] Theme toggle button (🌙 or ☀️) is present
- [ ] Form with all inputs is visible
- [ ] Filter buttons (All/Active/Completed) are visible
- [ ] Sort dropdown shows options
- [ ] Empty state message: "No todos yet..." appears

---

## 2. Creating Todos

### Basic Todo

- [ ] Enter title: "Buy groceries"
- [ ] Submit form (click "Add Todo" or press Enter)
- [ ] Todo appears in list
- [ ] Form clears after submission
- [ ] Empty state disappears

### Todo with Description

- [ ] Add todo: "Meeting" with description "Team standup at 10am"
- [ ] Description appears below title
- [ ] Description wraps correctly on small screens

### Todo with Due Date

- [ ] Add todo: "Project Deadline" with future date
- [ ] Date appears formatted (e.g., "Jan 15, 2026, 10:00 AM")
- [ ] Relative time appears (e.g., "in 5 days")
- [ ] 📅 icon appears

### Todo with Reminder

- [ ] Add todo with due date + reminder (1 hour before)
- [ ] 🔔 "Reminder set" appears in meta
- [ ] No errors in console

### Validation Tests

- [ ] Try to add todo with past date → Should show error
- [ ] Try to add reminder that would be in past → Should show error
- [ ] Error message is red and clearly visible
- [ ] Error clears when form is corrected

---

## 3. Completing Todos

- [ ] Click checkbox on a todo
- [ ] Todo fades (opacity decreases)
- [ ] Title gets strikethrough
- [ ] State persists after page reload
- [ ] Click again to uncheck → Strikethrough removes

---

## 4. Editing Todos

- [ ] Click ✏️ (edit) button on a todo
- [ ] Form populates with todo data
- [ ] Submit button changes to "Update Todo"
- [ ] "Cancel" button appears
- [ ] Update todo title
- [ ] Click "Update Todo"
- [ ] Changes appear in list
- [ ] Form returns to "Add Todo" mode

### Cancel Edit

- [ ] Start editing a todo
- [ ] Click "Cancel"
- [ ] Form clears
- [ ] Returns to "Add Todo" mode

---

## 5. Deleting Todos

- [ ] Click 🗑️ (delete) button
- [ ] Confirmation dialog appears
- [ ] Click "OK" → Todo is removed
- [ ] Try again and click "Cancel" → Todo remains

---

## 6. Filtering

### Active Filter

- [ ] Create mix of completed and active todos
- [ ] Click "Active" filter
- [ ] Only incomplete todos show
- [ ] Filter button is highlighted (blue)
- [ ] aria-pressed="true" on active button

### Completed Filter

- [ ] Click "Completed" filter
- [ ] Only completed todos show
- [ ] Filter persists after page reload

### All Filter

- [ ] Click "All" filter
- [ ] All todos (both active and completed) show

---

## 7. Sorting

### Sort by Date Created (default)

- [ ] Most recent todos appear first

### Sort by Due Date

- [ ] Change sort to "Due Date"
- [ ] Todos with earliest due dates appear first
- [ ] Todos without due dates appear last
- [ ] Sort persists after page reload

### Sort by Title

- [ ] Change sort to "Title"
- [ ] Todos appear alphabetically (A-Z)

---

## 8. Dark Mode

### Auto Mode (System Preference)

- [ ] Default theme matches system preference
- [ ] If system is dark → App is dark
- [ ] If system is light → App is light

### Manual Toggle

- [ ] Click theme toggle button
- [ ] Theme switches (light ↔ dark)
- [ ] Button icon changes (🌙 ↔ ☀️)
- [ ] Colors invert properly
- [ ] All text remains readable
- [ ] Theme preference persists after reload

### Color Contrast

- [ ] Text is readable in both themes
- [ ] Focus states are visible
- [ ] Borders are visible
- [ ] No accessibility issues

---

## 9. Responsive Design

### Desktop (800px+)

- [ ] Form has 2-column layout (Due Date | Reminder)
- [ ] Filters and sort are on same row
- [ ] Todos display comfortably

### Tablet (640px - 799px)

- [ ] Form has 2 columns
- [ ] Layout adapts smoothly

### Mobile (<640px)

- [ ] Form stacks vertically (1 column)
- [ ] Filters stack vertically
- [ ] Buttons are full width
- [ ] Filter buttons expand to fill row
- [ ] All tap targets are minimum 44x44px
- [ ] Text is readable without zoom
- [ ] No horizontal scrolling

---

## 10. Accessibility

### Keyboard Navigation

- [ ] Tab through all interactive elements
- [ ] Tab order is logical (top to bottom)
- [ ] Focus ring is visible on all elements
- [ ] Enter submits form
- [ ] Space toggles checkboxes
- [ ] Esc closes dialogs (if any)

### Screen Reader (Optional)

- [ ] All inputs have associated labels
- [ ] Buttons have aria-labels
- [ ] Filter buttons have aria-pressed
- [ ] List has role="list"
- [ ] Headings are properly structured

### Focus Management

- [ ] Focus visible on all interactive elements
- [ ] Focus ring is high contrast (blue/primary color)
- [ ] No focus traps
- [ ] Focus doesn't disappear

---

## 11. Data Persistence

### localStorage

- [ ] Add several todos
- [ ] Refresh page (F5)
- [ ] All todos still present
- [ ] Completed states preserved
- [ ] Filter/sort preferences preserved
- [ ] Theme preference preserved

### Storage Errors

- [ ] Open DevTools → Application → Storage
- [ ] Check localStorage contains data
- [ ] Size is reasonable (not excessive)

---

## 12. Performance

### Large Lists

- [ ] Add 50+ todos (use a script or manually)
- [ ] List renders smoothly (no lag)
- [ ] Scrolling is smooth
- [ ] Filtering/sorting is instant
- [ ] No memory leaks (check DevTools Performance)

### Lazy Rendering

- [ ] Check console logs for batch rendering
- [ ] Initial load is fast
- [ ] Page remains responsive while rendering

---

## 13. Offline Support (PWA)

### Service Worker Registration

- [ ] Check console: "Service Worker registered"
- [ ] DevTools → Application → Service Workers
- [ ] Service worker is active

### Offline Functionality

- [ ] Open app
- [ ] DevTools → Network → Throttling → Offline
- [ ] Refresh page
- [ ] App still loads (from cache)
- [ ] Can view existing todos
- [ ] Can add/edit/delete todos (stored in localStorage)
- [ ] Re-enable network → Everything syncs

### Install as PWA

- [ ] Browser shows "Install" icon in address bar
- [ ] Click install → App installs
- [ ] Open as standalone app
- [ ] App works independently of browser

---

## 14. Notifications

### Permission Request

- [ ] On first load, browser prompts for notification permission
- [ ] Grant permission
- [ ] Check console: "Notification permission granted"

### Reminder Notifications

- [ ] Add todo with due date 2 minutes in future
- [ ] Set reminder: "1 hour before" (won't fire in test)
- [ ] For testing, modify script to use shorter interval
- [ ] Wait for reminder time
- [ ] Notification appears (desktop/system notification)
- [ ] Click notification → Opens app

### Browser Compatibility

- [ ] Test in Microsoft Edge (best support)
- [ ] Notifications work reliably
- [ ] Icon appears in notification

---

## 15. Due Date Indicators

### Overdue Todos

- [ ] Manually set due date in past (edit todo)
- [ ] ⚠️ icon appears
- [ ] Text is red
- [ ] "X days ago" appears

### Due Soon (< 24 hours)

- [ ] Set due date within 24 hours
- [ ] ⏰ icon appears
- [ ] Text is blue/primary color
- [ ] "in X hours" appears

### Normal Due Date

- [ ] Set due date > 24 hours
- [ ] 📅 icon appears
- [ ] Text is normal color

---

## 16. Error Handling

### Form Validation

- [ ] Try submitting empty form → "Title required" (browser validation)
- [ ] Add past due date → Custom error message
- [ ] Error message is clear and actionable
- [ ] Error disappears when corrected

### Storage Quota (Optional)

- [ ] Fill localStorage to quota (difficult to test)
- [ ] App shows friendly error message
- [ ] App doesn't crash

---

## 17. Edge Cases

### Empty States

- [ ] Delete all todos → Empty state appears
- [ ] Filter by "Active" with no active todos → Empty state
- [ ] Filter by "Completed" with no completed → Empty state

### Long Text

- [ ] Add todo with very long title (100 chars)
- [ ] Add todo with very long description (500 chars)
- [ ] Text wraps properly
- [ ] No layout breaking

### Special Characters

- [ ] Add todo with emojis: "🎉 Party time"
- [ ] Add todo with HTML: `<script>alert('test')</script>`
- [ ] HTML is escaped (displays as text, not executed)
- [ ] No XSS vulnerabilities

### Rapid Actions

- [ ] Rapidly add multiple todos
- [ ] Rapidly toggle checkboxes
- [ ] Rapidly switch filters
- [ ] No crashes or errors

---

## 18. Browser Compatibility

Test in multiple browsers:

### Microsoft Edge (Primary Target)

- [ ] All features work
- [ ] PWA install works
- [ ] Service Worker registers
- [ ] Notifications work
- [ ] No console errors

### Chrome

- [ ] All features work
- [ ] Visual parity with Edge

### Firefox

- [ ] All features work
- [ ] Some notification differences expected

### Safari (if available)

- [ ] Basic functionality works
- [ ] PWA support may differ
- [ ] Notification support may be limited

---

## 19. Backend (Optional - if server is running)

### Server Setup

- [ ] `cd server`
- [ ] `npm install`
- [ ] Generate VAPID keys
- [ ] Configure .env
- [ ] `npm run dev`
- [ ] Server starts on port 3000

### API Endpoints

- [ ] `curl http://localhost:3000/health` → Returns OK
- [ ] `/vapid-public-key` returns public key
- [ ] Can subscribe to push
- [ ] Can send test notification

---

## 20. Console Checks

Throughout testing:

- [ ] No JavaScript errors
- [ ] No 404 errors (except favicon on first load)
- [ ] Service Worker logs are present
- [ ] Performance is acceptable (no warnings)

---

## Results Summary

**Total Checks**: ~150+
**Passed**: **_
**Failed**: _**
**Notes**:

---

## Common Issues & Solutions

### Service Worker not registering

- Ensure you're on localhost or HTTPS
- Check console for errors
- Try hard refresh (Ctrl+Shift+R)

### Notifications not appearing

- Check browser permissions
- Ensure notification permission granted
- Check system Do Not Disturb mode
- Verify due date/reminder times are correct

### Data not persisting

- Check localStorage isn't disabled
- Check browser privacy settings
- Try incognito mode to test fresh state

### Layout issues

- Check browser zoom level (should be 100%)
- Inspect responsive breakpoints in DevTools
- Verify CSS is loaded

---

**Tester Name**: ******\_******
**Date**: ******\_******
**Browser**: ******\_******
**OS**: ******\_******
