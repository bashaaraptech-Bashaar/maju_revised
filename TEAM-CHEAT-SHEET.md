# MAJU Portal — Team Cheat Sheet

A simple reference for understanding the project. Read the files in the order below.

## 1. How the website works

1. A person opens an HTML page in the browser.
2. They fill in a form and press a button.
3. The browser sends the form to an Express route in a `.js` file.
4. The route checks the information and, when needed, reads or updates `data/students.xlsx`.
5. The server sends an HTML page back to the browser.

**In short:** HTML form → Express route → helper/Excel function → HTML response.

## 2. What each language or technology does

| Technology | What it does in this project |
|---|---|
| HTML | Creates headings, forms, buttons, navigation and tables. |
| CSS | Controls colours, spacing, sizes, layout and mobile appearance. |
| JavaScript | Adds Show/Hide Password and runs server-side logic. |
| Node.js | Runs JavaScript outside the browser. |
| Express | Receives browser requests and chooses which function handles them. |
| ExcelJS | Reads and writes the `.xlsx` workbook. |

## 3. Important files

### `pages/`
These files are the pages the user sees. For example:
- `login.html` — student login.
- `register.html` — student registration.
- `teacher-login.html` — teacher login.
- `student-dashboard.html` — student's dashboard.
- `teacher-dashboard.html` — teacher's dashboard.
- `students.html` — teacher's student list.

The double braces such as `{{name}}` are blanks filled by the server. Triple braces such as `{{{rows}}}` are used for HTML rows built by the server.

### `public/style.css`
Contains the website design. Change this file to adjust:
- colours in `:root`;
- form fields and buttons;
- sidebar and dashboard layout;
- cards and tables;
- mobile layout inside `@media`.

### `public/app.js`
Contains the small browser-side Show/Hide Password feature. It finds buttons with `data-toggle-password`, finds the matching input, and changes its type between `password` and `text`.

### `server.js`
The starting point of the backend.
- Creates the Express application.
- Reads form data.
- Serves CSS and browser JavaScript from `public`.
- Creates login sessions.
- Handles the shared POST `/logout` route.
- Loads student and teacher routes.

### `student-routes.js`
Contains routes for student actions:
- `GET /` — show student login.
- `GET /register` — show registration form.
- `POST /register` — validate and save a new student.
- `POST /login` — check student email and password.
- `GET /student` — show the logged-in student's dashboard.
- `GET /profile` — show the logged-in student's profile.

### `teacher-routes.js`
Contains teacher actions:
- `GET /teacher-login` and `POST /teacher-login` — teacher login.
- `GET /teacher` — teacher dashboard.
- `GET /students` — list, search and filter students.
- `GET /students/:id` — view one student's details.
- `GET /students/:id/edit` and `POST /students/:id/edit` — edit a record.
- `POST /students/:id/delete` — delete a record.
- `GET /export` — download an Excel report without password hashes.

The `:id` part means the student ID is supplied in the URL.

### `excel.js`
Only this file reads and writes the workbook.
- `readData()` — opens Excel and returns the students as a JavaScript array.
- `saveData(data)` — writes the array back into Excel.
- `changeData(change)` — reads the latest data, runs a change function, then saves it. It queues changes so two writes in this one server process do not overlap.

### `helpers.js`
Shared functions used by both route files:
- `safe(text)` — escapes special HTML characters before displaying user-entered text.
- `showPage(...)` — opens an HTML file and fills its placeholders.
- `departmentOptions(...)` — builds the department dropdown options.
- `checkDetails(...)` — checks required student details.
- `logIn(...)` — creates a fresh session after successful login.
- `onlyFor(role)` — blocks a page unless the logged-in user has the required role.

## 4. Simple JavaScript terms

| Code | Meaning |
|---|---|
| `const` | Creates a variable that will not be reassigned. |
| `let` | Creates a variable that can be reassigned. |
| `if / else` | Chooses what to do based on a condition. |
| `for` | Repeats code a set number of times or over a list. |
| `.find()` | Finds the first matching item in an array. |
| `.filter()` | Makes a new array containing matching items. |
| `.push()` | Adds an item to an array. |
| `async / await` | Waits for an operation that takes time, such as reading Excel. |
| `module.exports` | Makes functions available to another JavaScript file. |
| `require()` | Loads another file or installed package. |

## 5. How registration works

1. The registration HTML form sends a POST request to `/register`.
2. `student-routes.js` reads the name, email, department and passwords.
3. `helpers.checkDetails()` checks the basic details.
4. `bcrypt.hash()` converts the password into a one-way hash.
5. `changeData()` checks whether the email is already used and adds the new student.
6. `excel.js` saves the updated records in `students.xlsx`.
7. The student is sent back to the login page with their new Student ID.

Passwords are not stored as plain text.

## 6. How login works

1. The form sends email and password to the login route.
2. The route finds the account in Excel (or uses the teacher settings from `.env`).
3. `bcrypt.compare()` compares the typed password with the stored hash.
4. If it matches, `helpers.logIn()` creates a session.
5. The session remembers the user's role and, for students, their student ID.
6. `onlyFor()` checks that role before protected pages are shown.

## 7. How the Excel file is organized

The `Students` worksheet stores:
- Student ID
- Full Name
- Email
- Department
- Registration Date
- Password Hash

The `Info` worksheet stores the last used student ID number. This helps generate the next ID.

The downloadable teacher report does **not** include the password hash.

## 8. How to run the project

Open the terminal in the folder containing `package.json`:

```cmd
npm install
copy .env.example .env
npm start
```

Open `http://localhost:3000` in the browser. The `.env` file must contain a session secret and teacher email/password hash. See `README.md` for how to generate them.

## 9. Common problems

| Problem | What to check |
|---|---|
| `ENOENT package.json` | The terminal is in the wrong folder. Move to the folder containing `package.json`. |
| `SESSION_SECRET is missing` | Create `.env` from `.env.example` and fill it in. |
| Teacher login does not work | Check `TEACHER_EMAIL` and `TEACHER_PASSWORD_HASH` in `.env`. |
| Excel file is locked | Close `students.xlsx` in Microsoft Excel and try again. |
| `Cannot GET /` | Check that the server is running and that you opened the correct port. This project uses port 3000 by default. |
| CSS is missing | Check that `public/style.css` exists and the page links to `/style.css`. |

## 10. Questions the team should be able to answer

1. What is the difference between a GET request and a POST request?
2. Which file starts the server?
3. Which file handles student registration?
4. Why do we hash passwords?
5. What does `onlyFor("teacher")` do?
6. Why does `excel.js` contain `readData()` and `saveData()`?
7. What is stored in the session?
8. Why should `students.xlsx` and `.env` stay private?
9. Why is a persistent disk required when hosting the workbook?
10. Why is Excel unsuitable for a large number of simultaneous users?

## 11. Important deployment note

This is a small educational project, not a production-ready university system. Before public deployment, add a persistent session store, CSRF protection and persistent private storage for the workbook. Read the deployment warning in `README.md` before using real student data.
