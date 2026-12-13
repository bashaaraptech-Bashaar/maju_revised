
// Start here. This file sets up the server.

const express = require("express");
const session = require("express-session");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// Simple settings for the MAJU Portal.
const SESSION_SECRET = "maju-portal-simple-session-key";

// Let the server read what the user types into HTML forms.
app.use(express.urlencoded({ extended: false, limit: "10kb" }));

// Files in "public" (CSS and browser JavaScript) can be opened by anyone.
app.use(express.static(path.join(__dirname, "public")));

// A session remembers who is logged in.
app.use(
  session({
    name: "maju.sid",
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      maxAge: 60 * 60 * 1000,
    },
  })
);

// One logout route is shared by students and teachers.
app.post("/logout", function (req, res, next) {
  const role = req.session.user ? req.session.user.role : "student";

  req.session.destroy(function (error) {
    if (error) {
      return next(error);
    }

    res.clearCookie("maju.sid");
    res.redirect(role === "teacher" ? "/teacher-login" : "/");
  });
});

// The pages are split into two route files.
app.use(require("./student-routes"));
app.use(require("./teacher-routes"));

// Runs if something unexpected goes wrong.
app.use(function (error, req, res, next) {
  console.error(error);
  res.status(500).send(
    "Something went wrong. If students.xlsx is open in Excel, close it and try again."
  );
});

app.listen(PORT, function () {
console.log("MAJU Portal is running at http://localhost:" + PORT);
});
