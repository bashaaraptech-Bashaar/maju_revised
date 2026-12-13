
// Everything a teacher can do

const express = require("express");
const ExcelJS = require("exceljs");
const { readData, changeData } = require("./excel");
const helpers = require("./helpers");

const router = express.Router();
const teacherOnly = helpers.onlyFor("teacher");

// Simple teacher login credentials.
const TEACHER_EMAIL = "teacher@maju.edu.pk";
const TEACHER_PASSWORD = "teacher123";

// Teacher login page.
router.get("/teacher-login", function (req, res) {
  helpers.showPage(res, "teacher-login.html", {
    message: ""
  });
});

// Check teacher login details.
router.post("/teacher-login", function (req, res, next) {
  const form = req.body || {};

  const email = String(form.email || "").trim().toLowerCase();
  const password = String(form.password || "");

  if (
    email === TEACHER_EMAIL &&
    password === TEACHER_PASSWORD
  ) {
    helpers.logIn(req, res, next, {
      role: "teacher"
    }, "/teacher");
  } else {
    helpers.showPage(res, "teacher-login.html", {
      message: "Wrong email or password."
    });
  }
});

// Teacher dashboard: totals, departments and recent registrations.
router.get("/teacher", teacherOnly, async function (req, res) {
  const data = await readData();

  let departmentRows = "";

  for (const department of helpers.departments) {
    const count = data.students.filter(
      (s) => s.department === department
    ).length;

    departmentRows += `
      <tr>
        <td>${department}</td>
        <td>${count}</td>
      </tr>
    `;
  }

  // Show the five newest students.
  let recentRows = "";

  for (const student of data.students.slice(-5).reverse()) {
    recentRows += `
      <tr>
        <td>${helpers.safe(student.name)}</td>
        <td>${helpers.formatDate(student.date)}</td>
      </tr>
    `;
  }

  helpers.showPage(res, "teacher-dashboard.html", {
    total: data.students.length,
    departmentRows: departmentRows,
    recentRows: recentRows
  });
});

// Student table with search and department filter.
router.get("/students", teacherOnly, async function (req, res) {
  const search = String(req.query.search || "").trim();
  const department = String(req.query.department || "");

  const text = search.toLowerCase();
  const data = await readData();

  let rows = "";

  for (const s of data.students) {
    const matchesSearch =
      s.name.toLowerCase().includes(text) ||
      s.id.toLowerCase().includes(text);

    const matchesDepartment =
      department === "" || s.department === department;

    if (matchesSearch && matchesDepartment) {
      const id = encodeURIComponent(s.id);

      rows += `
        <tr>
          <td>${helpers.safe(s.id)}</td>
          <td>${helpers.safe(s.name)}</td>
          <td>${helpers.safe(s.email)}</td>
          <td>${helpers.safe(s.department)}</td>
          <td>${helpers.formatDate(s.date)}</td>
          <td class="actions">
            <a href="/students/${id}">View</a>
            <a href="/students/${id}/edit">Edit</a>

            <form method="post"
              action="/students/${id}/delete"
              onsubmit="return confirm('Delete this record?')">

              <button class="link danger">Delete</button>
            </form>
          </td>
        </tr>
      `;
    }
  }

  if (rows === "") {
    rows = `
      <tr>
        <td colspan="6">No students found.</td>
      </tr>
    `;
  }

  helpers.showPage(res, "students.html", {
    search: search,
    options: helpers.departmentOptions(department),
    rows: rows
  });
});

// Find one student using their ID.
async function findStudent(id) {
  const data = await readData();

  return data.students.find((s) => s.id === id);
}

// View student details.
router.get("/students/:id", teacherOnly, async function (req, res) {
  const student = await findStudent(req.params.id);

  if (!student) {
    return res.status(404).send("Student not found.");
  }

  helpers.showPage(res, "student-view.html", {
    id: student.id,
    name: student.name,
    email: student.email,
    department: student.department,
    date: helpers.formatDate(student.date)
  });
});

// Display the student edit page.
function showEditPage(res, message, id, form) {
  helpers.showPage(res, "student-edit.html", {
    message: message,
    id: id,
    name: form.name,
    email: form.email,
    options: helpers.departmentOptions(form.department)
  });
}

// Open edit page.
router.get("/students/:id/edit", teacherOnly, async function (req, res) {
  const student = await findStudent(req.params.id);

  if (!student) {
    return res.status(404).send("Student not found.");
  }

  showEditPage(res, "", student.id, student);
});

// Save edited student details.
router.post("/students/:id/edit", teacherOnly, async function (req, res) {
  const id = req.params.id;
  const form = req.body || {};

  const name = String(form.name || "").trim();
  const email = String(form.email || "").trim().toLowerCase();
  const department = String(form.department || "");

  let message = helpers.checkDetails(name, email, department);

  if (message === "") {
    message = await changeData(function (data) {
      const student = data.students.find((s) => s.id === id);

      const emailTaken = data.students.some(
        (s) => s.email === email && s.id !== id
      );

      if (!student) {
        return "Student not found.";
      }

      if (emailTaken) {
        return "This email is already registered.";
      }

      student.name = name;
      student.email = email;
      student.department = department;

      return "";
    });
  }

  if (message === "") {
    res.redirect("/students");
  } else {
    showEditPage(res, message, id, {
      name: name,
      email: email,
      department: department
    });
  }
});

// Delete a student record.
router.post("/students/:id/delete", teacherOnly, async function (req, res) {
  await changeData(function (data) {
    data.students = data.students.filter(
      (s) => s.id !== req.params.id
    );

    return "";
  });

  res.redirect("/students");
});

// Download Excel report without password hashes.
router.get("/export", teacherOnly, async function (req, res) {
  const data = await readData();

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Students");

  sheet.columns = [
    { header: "Student ID", key: "id", width: 18 },
    { header: "Full Name", key: "name", width: 25 },
    { header: "Email", key: "email", width: 30 },
    { header: "Department", key: "department", width: 28 },
    { header: "Registration Date", key: "date", width: 20 }
  ];

  // Add student information without password hashes.
  for (const student of data.students) {
    sheet.addRow({
      id: student.id,
      name: student.name,
      email: student.email,
      department: student.department,
      date: student.date
    });
  }

  // Style the heading row.
  sheet.getRow(1).eachCell(function (cell) {
    cell.font = {
      bold: true,
      color: { argb: "FFFFFFFF" }
    };

    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0D1B45" }
    };
  });

  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = "A1:E1";

  // Create department summary sheet.
  const summary = workbook.addWorksheet("Summary");

  summary.columns = [
    { width: 30 },
    { width: 12 }
  ];

  summary.addRow(["Department", "Students"]).font = {
    bold: true
  };

  for (const department of helpers.departments) {
    const count = data.students.filter(
      (s) => s.department === department
    ).length;

    summary.addRow([department, count]);
  }

  summary.addRow([
    "Total",
    data.students.length
  ]).font = {
    bold: true
  };

  // Download the Excel report.
  const today = new Date().toLocaleDateString("en-CA");

  res.attachment("students-report-" + today + ".xlsx");

  await workbook.xlsx.write(res);
  res.end();
});

module.exports = router;
