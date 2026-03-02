import express from "express";
import multer from "multer";
import path from "path";
import session from "express-session";
import { fileURLToPath } from "url";

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


app.use("/uploads", express.static("uploads"));

import mysql from "mysql2";

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "Root@123",   // your password
  database: "jobportal"
}); 

db.connect(err => {
  if (err) {
    console.error("Database connection failed:", err);
  } else {
    console.log("MySQL Connected...");
  }
});

import fs from "fs";

const uploadPath = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath);
}

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(session({
  secret: "infonet_secret_key",
  resave: false,
  saveUninitialized: false
}));

// app.use("/uploads", express.static(__dirname));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
/* ================= FILE UPLOAD CONFIG ================= */

const storage = multer.diskStorage({
  // destination: (req, file, cb) => cb(null, __dirname),
  destination: (req, file, cb) => cb(null, path.join(__dirname, "uploads")),
  filename: (req, file, cb) =>
    cb(null, Date.now() + "-" + file.originalname)
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
});


app.get("/", (req, res) => {

  const { title, location } = req.query;
let sql = "SELECT * FROM jobs WHERE status='active'";
let params = [];

if (title) {
  sql += " AND title LIKE ?";
  params.push(`%${title}%`);
}

if (location) {
  sql += " AND location LIKE ?";
  params.push(`%${location}%`);
}

sql += " ORDER BY created_at DESC";

db.query(sql, params, (err, results) => {

  if (err) {
    console.error(err);
    return res.send("Database Error");
  }

  const jobCards = results.map(job => `
    <div class="job-card">
      <div>
        <h3>${job.title}</h3>
        <p>${job.department} • ${job.location}</p>
      </div>
      <a href="/job/${job.id}" class="view-btn">View</a>
    </div>
  `).join("");
res.send(`
<!DOCTYPE html>
<html>
<head>
<title>Infonet Careers</title>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap" rel="stylesheet">
<style>
body{margin:0;font-family:Poppins;background:#F4F6F9}
.navbar{background:white;padding:20px 60px;display:flex;justify-content:space-between}
.logo{font-weight:700;color:#6C2EB9;font-size:22px}
.hero{background:linear-gradient(135deg,#6C2EB9,#E53935);color:white;padding:70px 60px}
.container{padding:40px 60px}
.job-card{
background:white;padding:20px;margin-bottom:15px;
border-radius:10px;display:flex;
justify-content:space-between;align-items:center;
box-shadow:0 4px 15px rgba(0,0,0,0.05);
}
.job-card h3{margin:0;color:#6C2EB9}
.view-btn{
background:#E53935;color:white;
padding:8px 16px;border-radius:6px;text-decoration:none;
}
.footer{text-align:center;padding:30px;background:linear-gradient(135deg,#6C2EB9,#E53935);margin-top:40px}
</style>
</head>
<body>

<div class="navbar">
  <div class="logo">INFONET</div>
  <a href="/admin/login">admin</a>
</div>

<div class="hero">
  <h1>Build the Future With Us</h1>
  <form method="GET" action="/" style="margin-top:30px;display:flex;gap:15px;">
    <input type="text" name="title" placeholder="Search job title"
      style="flex:1;padding:14px;border-radius:8px;border:none;">
    <input type="text" name="location" placeholder="Search location"
      style="flex:1;padding:14px;border-radius:8px;border:none;">
    <button type="submit"
      style="padding:14px 25px;background:white;color:black;border:none;border-radius:8px;cursor:pointer;">
      Search Jobs
    </button>
  </form>
</div>

<div class="container">
${jobCards || "<p>No jobs found</p>"}
</div>

<div class="footer">
© Copyright 2026 INFONETCOMM Enterprises Private Limited | All Rights Reserved
</div>

</body>
</html>
  `);
    });
});

app.get("/job/:id", (req, res) => {                                                                              
 const jobId = req.params.id;

  const sql = "SELECT * FROM jobs WHERE id = ? AND status='active'";

  db.query(sql, [jobId], (err, results) => {

    if (err) {
      console.error(err);
      return res.send("Database error");
    }

    if (results.length === 0) {
      return res.send("Job not found");
    }

    const job = results[0];

    res.send(`
<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${job.title}</title>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap" rel="stylesheet">
<style>
body{margin:0;font-family:Poppins;background:#F4F6F9}
.container{
max-width:900px;margin:60px auto;background:white;
padding:40px;border-radius:12px;
box-shadow:0 10px 25px rgba(0,0,0,0.08)
}
h2{color:#6C2EB9}
.meta{color:#777;margin-bottom:20px}
.apply-btn{
background:#E53935;color:white;
padding:12px 20px;border-radius:8px;text-decoration:none
}
.apply-btn:hover{opacity:0.9}
</style>
</head>
<body>

<div class="container">
<h2>${job.title}</h2>
<p class="meta">${job.department} • ${job.location}</p>
<p>${job.description}</p>
<br>
<a href="/apply/${job.id}" class="apply-btn">Apply Now</a>
</div>

</body>
</html>
`);
  });
});


/* ================= APPLY PAGE ================= */

app.get("/apply/:id", (req, res) => {
 const jobId = req.params.id;

  const sql = "SELECT * FROM jobs WHERE id = ?";

  db.query(sql, [jobId], (err, results) => {

    if (err) {
      console.error(err);
      return res.send("Database error");
    }

    if (results.length === 0) {
      return res.send("Job not found");
    }

    const job = results[0];

  res.send(`
<!DOCTYPE html>
<html>
<head>
<title>Apply - ${job.title}</title>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap" rel="stylesheet">
<style>
body{
  margin:0;
  font-family:Poppins;
  background:#F4F6F9;
  display:flex;
  justify-content:center;
  align-items:center;
  height:100vh;
}
.card{
  background:white;
  width:500px;
  padding:40px;
  border-radius:12px;
  box-shadow:0 10px 25px rgba(0,0,0,0.08);
}
h2{
  text-align:center;
  color:#6C2EB9;
  margin-bottom:30px;
}
input{
  width:100%;
  padding:12px;
  margin-bottom:15px;
  border-radius:8px;
  border:1px solid #ddd;
}
button{
  width:100%;
  padding:14px;
  background:#E53935;
  color:white;
  border:none;
  border-radius:8px;
  font-size:16px;
  cursor:pointer;
}
button:hover{opacity:0.9}
</style>
</head>
<body>

<div class="card">
  <h2>Apply for ${job.title}</h2>

  <form method="POST" enctype="multipart/form-data">
    <input name="name" placeholder="Candidate Name" required>
    <input type="tel" name="mobile" placeholder="Mobile Number" pattern="[0-9]{10}" maxlength="10" minlength="10" required>
<input type="email" name="email" placeholder="Email ID" pattern="[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}" maxlength="254" required>

    <input name="nativeLocation" placeholder="Native Location">
    <input name="preferredLocation" placeholder="Preferred Job Location">
    <input type="file" name="resume" accept=".pdf" required>
    <button type="submit">Submit Application</button>
  </form>
</div>

</body>
</html>
`);
});
});

/* ================= HANDLE APPLICATION ================= */


//new updation
app.post("/apply/:id", upload.single("resume"), (req, res) => {

  const jobId = req.params.id;

  if (!req.file) {
    return res.send("Resume upload failed");
  }

  const name = req.body.name;
  const mobile = req.body.mobile;
  const email = req.body.email;
  const nativeLocation = req.body.nativeLocation;
  const preferredLocation = req.body.preferredLocation;
  const resumeFile = req.file.filename;

  // 🔹 Get job title from database
  db.query("SELECT title FROM jobs WHERE id = ?", [jobId], (err, results) => {

    if (err) {
      console.log(err);
      return res.send("Database Error");
    }

    if (results.length === 0) {
      return res.send("Job not found");
    }

    const jobTitle = results[0].title;

    const sql = `
      INSERT INTO apply_detail
      (name, mobile, email, native_location, preferred_location, job_title, resume)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(sql,
      [name, mobile, email, nativeLocation, preferredLocation, jobTitle, resumeFile],
      (err) => {

        if (err) {
          console.log(err);
          return res.send("Database Error");
        }

        // ✅ Styled Thank You Page
        res.send(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Application Submitted</title>
          <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap" rel="stylesheet">
          <style>
            body { 
              font-family: Poppins; 
              background: #F4F6F9; 
              display:flex; 
              justify-content:center; 
              align-items:center; 
              height:100vh; 
              margin:0; 
            }
            .message-box { 
              background: white; 
              padding: 40px; 
              border-radius: 12px; 
              box-shadow: 0 10px 25px rgba(0,0,0,0.08); 
              text-align:center; 
              max-width: 400px;
            }
            h2 { color: #6C2EB9; margin-bottom: 20px; }
            p { font-size: 18px; margin-bottom: 30px; }
            a { 
              text-decoration:none; 
              background:#E53935; 
              color:white; 
              padding: 12px 20px; 
              border-radius:8px; 
            }
            a:hover { opacity: 0.9; }
          </style>
        </head>
        <body>
          <div class="message-box">
            <h2>Thank You for Applying!</h2>
            <p>Your application has been submitted successfully.<br>
            Our HR team will contact you shortly.</p>
            <a href="/">Back to Home</a>
          </div>
        </body>
        </html>
        `);

      });

  });

});
// /* ================= ADMIN PANEL ================= */




/* ================= ADMIN LOGIN PAGE ================= */
/* ================= ADMIN CONFIG ================= */

let adminUsername = "hr";
let adminPassword = "infonet1234";

app.get("/admin/login", (req, res) => {

  const errorMessage = req.query.error 
    ? `<div class="error">Invalid Username or Password</div>` 
    : "";

  res.send(`
  <!DOCTYPE html>
  <html>
  <head>
  <title>Admin Login</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap" rel="stylesheet">
  <style>
  body{
    margin:0;
    font-family:Poppins;
    background:linear-gradient(135deg,#6C2EB9,#E53935);
    display:flex;
    justify-content:center;
    align-items:center;
    height:100vh;
  }
  .login-box{
    background:white;
    width:350px;
    padding:40px;
    border-radius:12px;
    box-shadow:0 15px 30px rgba(0,0,0,0.2);
  }
  h2{text-align:center;color:#6C2EB9;}

  input{
    width:100%;
    padding:12px;
    margin-bottom:15px;
    border-radius:8px;
    border:1px solid #ddd;
  }

  button{
    width:100%;
    padding:12px;
    background:#E53935;
    color:white;
    border:none;
    border-radius:8px;
    cursor:pointer;
  }

  .error{
    background:#ffebee;
    color:#c62828;
    padding:10px;
    border-radius:6px;
    margin-bottom:15px;
    text-align:center;
    font-size:14px;
  }

  </style>
  </head>
  <body>
  <div class="login-box">
    <h2>INFONET Admin</h2>

    ${errorMessage}

    <form method="POST" action="/admin/login">
      <input name="username" placeholder="Username" required>
      <input type="password" name="password" placeholder="Password" required>
      <button type="submit">Sign In</button>
    </form>

    <div style="text-align:right;margin-top:10px;">
      <a href="/admin/forgot" style="font-size:14px;color:#6C2EB9;text-decoration:none;">
        Forgot Password?
      </a>
    </div>

  </div>
  </body>
  </html>
  `);
});


/* ================= FORGOT PASSWORD PAGE ================= */

app.get("/admin/forgot", (req, res) => {
  
  res.send(`
<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Change Password</title>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap" rel="stylesheet">
<style>
  body{
    margin:0;
    font-family:Poppins, sans-serif;
    background:linear-gradient(135deg,#6C2EB9,#E53935);
    display:flex;
    justify-content:center;
    align-items:center;
    height:100vh;
  }

  .box{
    background:white;
    width:350px;
    padding:40px;
    border-radius:12px;
    box-shadow:0 15px 30px rgba(0,0,0,0.2);
    text-align:center;
  }

  .box h2{
    color:#6C2EB9;
    margin-bottom:25px;
  }

  input{
    width:100%;
    padding:12px;
    margin-bottom:20px;
    border-radius:8px;
    border:1px solid #ddd;
    font-size:14px;
  }

  input:focus{
    outline:none;
    border-color:#6C2EB9;
    box-shadow:0 0 5px rgba(108,46,185,0.3);
  }

  button{
    width:100%;
    padding:12px;
    background:#E53935;
    color:white;
    border:none;
    border-radius:8px;
    font-weight:600;
    cursor:pointer;
    transition:0.3s;
  }

  button:hover{
    opacity:0.9;
  }

  .back{
    display:block;
    margin-top:15px;
    text-decoration:none;
    color:#6C2EB9;
    font-size:14px;
  }
</style>
</head>

<body>
  <div class="box">
    <h2>Change Password</h2>
    <form method="POST" action="/admin/forgot">
      <input type="password" name="newPassword" placeholder="New Password" required>
      <button type="submit">Update Password</button>
    </form>
    <a href="/admin/login" class="back">Back to Login</a>
  </div>
</body>
</html>
`);
});



/* ================= HANDLE PASSWORD UPDATE ================= */

app.post("/admin/forgot", (req, res) => {
  adminPassword = req.body.newPassword;

  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Password Updated</title>
    <style>
      body {
        margin: 0;
        font-family: Poppins, sans-serif;
        background: linear-gradient(135deg, #6C2EB9, #E53935);
        display: flex;
        justify-content: center;
        align-items: center;
        height: 100vh;
        color: #fff;
      }
      .box {
        background: white;
        color: #000;
        padding: 30px;
        border-radius: 12px;
        text-align: center;
        box-shadow: 0 10px 25px rgba(0,0,0,0.15);
        max-width: 400px;
        width: 90%;
      }
      .box h2 {
        color: #6C2EB9;
        margin-bottom: 20px;
        font-size: 24px;
      }
      .btn-red {
        display: inline-block;
        padding: 10px 20px;
        background: #E53935;
        color: white;
        text-decoration: none;
        border-radius: 6px;
        font-weight: 600;
        margin-top: 20px;
      }
      .btn-red:hover {
        opacity: 0.9;
      }
    </style>
    </head>
    <body>
      <div class="box">
        <h2>Password Updated Successfully!</h2>
        <p>Your admin password has been changed.</p>
        <a href="/admin/login" class="btn-red">Go to Login</a>
      </div>
    </body>
    </html>
  `);
});

/* ================= HANDLE LOGIN ================= */

app.post("/admin/login", (req, res) => {
  const { username, password } = req.body;

  if (username === adminUsername && password === adminPassword) {
    req.session.admin = username;
    res.redirect("/admin/dashboard");
  } else {
    res.redirect("/admin/login?error=1");
  }
});


/* ================= AUTH CHECK ================= */

function isAuthenticated(req, res, next){
  if(req.session.admin){
    next();
  } else {
    res.redirect("/admin/login");
  }
}


/* ================= DASHBOARD ================= */

//new updation
app.get("/admin/dashboard", isAuthenticated, (req, res) => {

  const sql = "SELECT * FROM apply_detail ORDER BY applied_at DESC";

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Fetch Error:", err);
      return res.send("Error loading dashboard");
    }

    const rows = results.map(a => `
      <tr>
        <td>${a.name}</td>
        <td>${a.mobile}</td>
        <td>${a.email}</td>
        <td>${a.native_location}</td>
        <td>${a.preferred_location}</td>
        <td>${a.job_title}</td>
        <td><a href="/uploads/${a.resume}" target="_blank">Download</a></td>
      </tr>
    `).join("");

    res.send(`
    <!DOCTYPE html>
    <html>
    <head>
    <title>Admin Dashboard</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap" rel="stylesheet">
    <style>
    body{margin:0;font-family:Poppins;background:#F4F6F9}
    .navbar{
      background:linear-gradient(135deg,#6C2EB9,#E53935);
      color:white;
      padding:20px 40px;
      display:flex;
      justify-content:space-between;
    }
    .container{padding:40px;}
    .card{
      background:white;
      padding:30px;
      border-radius:12px;
      box-shadow:0 10px 25px rgba(0,0,0,0.08);
      overflow-x:auto;
    }
    table{width:100%;border-collapse:collapse;}
    th{
      background:#6C2EB9;
      color:white;
      padding:12px;
    }
    td{
      padding:12px;
      border-bottom:1px solid #eee;
    }
    tr:hover{background:#f2f2f2;}
    a{color:#E53935;text-decoration:none;}
    .logout{
      background:white;
      color:#6C2EB9;
      padding:8px 15px;
      border-radius:6px;
      text-decoration:none;
    }
    </style>
    </head>
    <body>

   <div class="navbar">
  <div>INFONET Admin Panel</div>
  <div>
    <a href="/admin/jobs" class="logout">Manage Jobs</a>
    <a href="/admin/logout" class="logout">Logout</a>
  </div>
</div>

    <div class="container">
      <div class="card">
        <h2>Job Applications</h2>
        <table>
          <tr>
            <th>Name</th>
            <th>Mobile</th>
            <th>Email</th>
            <th>Native</th>
            <th>Preferred</th>
            <th>Job</th>
            <th>Resume</th>
          </tr>
          ${rows || "<tr><td colspan='7'>No Applications Yet</td></tr>"}
        </table>
      </div>
    </div>

    </body>
    </html>
    `);
  });

});

//manage jobs page
app.get("/admin/jobs", isAuthenticated, (req, res) => {

  db.query("SELECT * FROM jobs ORDER BY created_at DESC", (err, results) => {

    const rows = results.map(job => `
      <tr>
        <td>${job.title}</td>
        <td>${job.location}</td>
        <td>${job.department}</td>
        <td>${job.status}</td>
        <td>
          <a href="/admin/edit/${job.id}" class="edit">Edit</a>
          <a href="/admin/delete/${job.id}" class="delete">Delete</a>
        </td>
      </tr>
    `).join("");

    res.send(`
<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap" rel="stylesheet">
<style>
body{margin:0;font-family:Poppins;background:#F4F6F9}
.navbar{
background:linear-gradient(135deg,#6C2EB9,#E53935);
color:white;padding:20px 40px;
display:flex;justify-content:space-between
}
.container{padding:40px}
.card{
background:white;padding:30px;border-radius:12px;
box-shadow:0 10px 25px rgba(0,0,0,0.08);
overflow-x:auto
}
table{width:100%;border-collapse:collapse}
th{background:#6C2EB9;color:white;padding:12px}
td{padding:12px;border-bottom:1px solid #eee}
tr:hover{background:#f9f9f9}
.btn{
background:#E53935;color:white;
padding:8px 15px;border-radius:6px;
text-decoration:none
}
.edit{color:#6C2EB9;margin-right:10px}
.delete{color:#E53935}
@media(max-width:768px){
table,thead,tbody,tr,td,th{display:block}
tr{margin-bottom:15px}
}
</style>
</head>
<body>

<div class="navbar">
  <div>INFONET Manage Jobs</div>
  <div>
    <a href="/admin/add-job" class="btn">+ Add Job</a>
    <a href="/admin/dashboard" class="btn">Dashboard</a>
  </div>
</div>

<div class="container">
<div class="card">
<table>
<tr>
<th>Title</th>
<th>Location</th>
<th>Department</th>
<th>Status</th>
<th>Action</th>
</tr>
${rows || "<tr><td colspan='5'>No Jobs Found</td></tr>"}
</table>
</div>
</div>

</body>
</html>
`);
  });
});

//add job page
app.get("/admin/add-job", isAuthenticated, (req,res)=>{
res.send(`
<style>
body{font-family:Poppins;background:#F4F6F9;padding:40px}
.card{
background:white;padding:30px;border-radius:12px;
max-width:600px;margin:auto;
box-shadow:0 10px 25px rgba(0,0,0,0.08)
}
input,textarea{
width:100%;padding:12px;margin-bottom:15px;
border-radius:8px;border:1px solid #ddd
}
button{
background:#E53935;color:white;
padding:12px;border:none;border-radius:8px
}
h2{color:#6C2EB9;text-align:center}
</style>
<div class="card">
<h2>Add New Job</h2>
<form method="POST">
<input name="title" placeholder="Title" required>
<input name="location" placeholder="Location" required>
<input name="department" placeholder="Department" required>
<textarea name="description" placeholder="Description" required></textarea>
<button type="submit">Add Job</button>
</form>
</div>
`);
});

app.post("/admin/add-job", isAuthenticated, (req,res)=>{
const {title,location,department,description} = req.body;
db.query(
"INSERT INTO jobs (title,location,department,description) VALUES (?,?,?,?)",
[title,location,department,description],
()=> res.redirect("/admin/jobs")
);
});

//edit job page
app.get("/admin/edit/:id", isAuthenticated, (req,res)=>{

db.query("SELECT * FROM jobs WHERE id=?",[req.params.id],(err,result)=>{
if(result.length===0) return res.send("Job Not Found");
const job=result[0];

res.send(`
<!DOCTYPE html>
<html>
<head>
<title>Edit Job</title>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap" rel="stylesheet">

<style>
body{
  margin:0;
  font-family:Poppins;
  background:#F4F6F9;
}

.navbar{
  background:linear-gradient(135deg,#6C2EB9,#E53935);
  color:white;
  padding:20px 40px;
  display:flex;
  justify-content:space-between;
  align-items:center;
}

.navbar a{
  background:white;
  color:#6C2EB9;
  padding:8px 15px;
  border-radius:6px;
  text-decoration:none;
  font-weight:600;
}

.navbar a:hover{
  background:#6C2EB9;
  color:white;
}

.container{
  padding:40px;
  display:flex;
  justify-content:center;
}

.card{
  background:white;
  width:100%;
  max-width:700px;
  padding:40px;
  border-radius:12px;
  box-shadow:0 10px 25px rgba(0,0,0,0.08);
}

h2{
  margin-top:0;
  color:#6C2EB9;
}

label{
  font-weight:600;
  display:block;
  margin-top:15px;
  margin-bottom:5px;
}

input, textarea, select{
  width:100%;
  padding:12px;
  border-radius:8px;
  border:1px solid #ddd;
  font-family:Poppins;
  font-size:14px;
}

textarea{
  resize:vertical;
  min-height:120px;
}

button{
  margin-top:20px;
  width:100%;
  padding:12px;
  border:none;
  border-radius:8px;
  background:linear-gradient(135deg,#6C2EB9,#E53935);
  color:white;
  font-size:16px;
  font-weight:600;
  cursor:pointer;
}

button:hover{
  opacity:0.9;
}

@media(max-width:600px){
  .card{
    padding:20px;
  }
}
</style>
</head>

<body>

<div class="navbar">
  <div>INFONET Admin Panel</div>
  <a href="/admin/jobs">Back to Manage Jobs</a>
</div>

<div class="container">
  <div class="card">
    <h2>Edit Job</h2>

    <form method="POST" action="/admin/update/${job.id}">
      
      <label>Job Title</label>
      <input type="text" name="title" value="${job.title}" required>

      <label>Location</label>
      <input type="text" name="location" value="${job.location}" required>

      <label>Department</label>
      <input type="text" name="department" value="${job.department}" required>

      <label>Description</label>
      <textarea name="description" required>${job.description}</textarea>

      <label>Status</label>
      <select name="status">
        <option value="active" ${job.status === 'active' ? 'selected' : ''}>Active</option>
        <option value="inactive" ${job.status === 'inactive' ? 'selected' : ''}>Inactive</option>
      </select>

      <button type="submit">Update Job</button>

    </form>
  </div>
</div>

</body>
</html>

`);
});
});

app.post("/admin/edit/:id", isAuthenticated,(req,res)=>{
const {title,location,department,description}=req.body;
db.query(
"UPDATE jobs SET title=?,location=?,department=?,description=? WHERE id=?",
[title,location,department,description,req.params.id],
()=> res.redirect("/admin/jobs")
);
});

//update job status
app.post("/admin/update/:id", isAuthenticated, (req, res) => {

  const jobId = req.params.id;
  const { title, location, department, description, status } = req.body;

  const sql = `
    UPDATE jobs 
    SET title = ?, location = ?, department = ?, description = ?, status = ?
    WHERE id = ?
  `;

  db.query(sql, [title, location, department, description, status, jobId], (err) => {

    if (err) {
      console.error(err);
      return res.send("Database Error");
    }

    res.redirect("/admin/jobs");

  });

});
//add post job

app.post("/admin/add-job", isAuthenticated, (req, res) => {

  const { title, location, department, description, status } = req.body;

  // Basic validation
  if (!title || !location || !department || !description) {
    return res.send("All fields are required");
  }

  const sql = `
    INSERT INTO jobs (title, location, department, description, status)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.query(sql, [title, location, department, description, status], (err) => {

    if (err) {
      console.error(err);
      return res.send("Database Error");
    }

    // ✅ Redirect to Manage Jobs page after adding
    res.redirect("/admin/jobs");

  });

});





//delete job
app.get("/admin/delete/:id", isAuthenticated,(req,res)=>{
db.query("DELETE FROM jobs WHERE id=?",[req.params.id],
()=> res.redirect("/admin/jobs")
);
});

/* ================= LOGOUT ================= */

app.get("/admin/logout", (req,res)=>{
  req.session.destroy(()=>{
    res.redirect("/admin/login");
  });
});




/* ================= SERVER ================= */

app.listen(5000, () =>
  console.log("Server running on http://localhost:5000")

);
