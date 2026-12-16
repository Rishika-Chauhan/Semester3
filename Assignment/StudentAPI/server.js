
const express = require('express');

const app = express();
app.use(express.json());

// Temporary student storage
let students = [];
let id = 1;

// POST - Add a new student
app.post('/students', (req, res) => {
    const student = {
        id: id++,
        name: req.body.name,
        age: req.body.age,
        course: req.body.course,
        email: req.body.email
    };

    students.push(student);
    res.status(201).json(student);
});

// GET - Retrieve all students
app.get('/students', (req, res) => {
    res.json(students);
});

// PUT - Update student by ID
app.put('/students/:id', (req, res) => {
    const student = students.find(s => s.id == req.params.id);

    if (!student)
        return res.status(404).json({ message: "Student not found" });

    student.name = req.body.name ?? student.name;
    student.age = req.body.age ?? student.age;
    student.course = req.body.course ?? student.course;
    student.email = req.body.email ?? student.email;

    res.json(student);
});

// DELETE - Delete student by ID
app.delete('/students/:id', (req, res) => {
    const index = students.findIndex(s => s.id == req.params.id);

    if (index == -1)
        return res.status(404).json({ message: "Student not found" });

    students.splice(index, 1);
    res.json({ message: "Student deleted successfully" });
});

// Start server
app.listen(3000, () => {
    console.log("Server running on port 3000");
});
