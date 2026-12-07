require("dotenv").config();

// ===================================================================
// server.js - Express back-end for AfterSchool+
// Talks to MongoDB Atlas (native driver) and is hosted on Render.
// ===================================================================

// --------Imports----------------
const express = require("express");         // web framework for the REST API
const cors = require("cors");               // lets GitHub pages site call this server
const path = require("path");               // builds file paths that work on any OS
const { MongoClient, ObjectId } = require("mongodb");  //native MongoDB driver (no Mongoose)

// Create the Express app
const app = express();

//reads JSON sent in a request body so it is available as req.body (POST and PUT need this)
app.use(express.json());

//GitHub pages and Render are different origins, so the browser blocks
// requests between them unless the server allows it with CORS
app.use(cors());

//Logger middleware: runs for every request
// prints the time, the method (GET/POST/PUT) and the URL, then calls next()
// so the request carries on to the matching route
app.use(function(req, res, next) {
    console.log(new Date().toISOString() + " " + req.method + " " + req.url);
    next();
}); 

// Static file middleware: send lesson images from the "images" folder
// Express sends it e.g. images/math1.jpg
app.use("/images", express.static(path.join(__dirname, "images")));

// If the image wasn't found above, send an error message instead
app.use("/images", function(req, res) {
    res.status(404).send("Image not found");
});

//------Database connection -------
//the connection string comes from the MONGO_URI environment variable
// (.env locally, Environment settings on Render) so the password is never in the code
const client = new MongoClient(process.env.MONGO_URI);
let db; // set in startServer() once the connection is ready

// ------Routes----------------

// GET /lessons - return all lessons from the database as JSON
app.get("/lessons", async function(req, res) {
    try {
        //find({}) matches every document; toArray() turns the cursor into a normal array
        const lessons = await db.collection("lessons").find({}).toArray();
        res.json(lessons);
    } catch (err) {
        res.status(500).json({ error: "Could not fetch lessons" });
    }
});

// POST /orders - save a new order to the "orders" collection
app.post("/orders", async function(req, res) {
    try {
        //The front-end sends the order as JSON; express.json() put it in req.body
        const order = req.body;
        const result = await db.collection("orders").insertOne(order);
        res.status(201).json({ message: "Order saved", orderId: result.insertedId });
    } catch (err) {
        res.status(500).json({ error: "Could not save order" });
    }
});

// PUT /lessons/:id - update any attribute(s) of one lesson
app.put("/lessons/:id", async function(req, res) {
    try {
        // The id arrives in the URL as text; MongoDB's _id is an ObjectId, so convert it
        const id = new ObjectId(req.params.id);

        // $set changes only the fields sent in the body, to exactly the values sent,
        // e.g. {"sapce": 3} sets space to 3 (any number, not just +1/-1)
        const result = await db.collection("lessons").updateOne(
            { _id: id },
            { $set: req.body }
        );
        
        // matchedCount 0 means no lesson had that id
        if (result.matchedCount === 0) {
            return res.status(404).json({ error: "Lesson not found" });
        }

        res.json({ message: "Lesson updated" });
    } catch (err) {
        res.status(500).json({ error: "Could not update lesson" });
    }
});

// GET /enrolment/:lessonid - total spaces bought for one lesson
app.get("/enrolment/:lessonid", async function(req, res) {
    try {
        const lessonId = req.params.lessonid;

        // Find every order that includes this lesson
        // the dot in "lessons.lessonID" looks inside the array of objects
        const orders = await db.collection("orders")
            .find({ "lessons.lessonID": lessonId })
            .toArray();

        // An order can contain several lessons, so go through each one
        // and add up the spaces for the matching lesson
        let total = 0;
        orders.forEach(function(order) {
            order.lessons.forEach(function(item) {
                if (item.lessonID === lessonId) {
                    total += item.spaces;
                }
            });
        });
        // total stays 0 if nobody has bought this lesson
        res.json({ lessonID: lessonId, enrolment: total });
    } catch (err) {
        res.status(500).json({ error: "Could not get enrolment" });
    }
});

// GET /search?q=... - search all lesson fields at once
app.get("/search", async function(req, res) {
    try {
        // The text aftwr ?q= in the URL (empty string if it is missing)
        const q = (req.query.q || "").trim();

        // Escape special regex characters so the text is searched literally
        const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        // "i" = case-insensitive so "hendon" matches "Hendon"
        const regex = new RegExp(safe, "i");
        
        // $or returns a lesson if ANY of these conditions match
        const results = await db.collection("lessons").find({
            $or: [
                { topic: regex },  // text field: regex works directly
                { location: regex }, // text field: regex works directly
                {

                    //price is a number, so convert it to text first ($toString),
                    //then check it with $regexMatch
                    $expr: {
                        $regexMatch: {
                            input: { $toString: "$price" },
                            regex: safe,
                            options: "i"
                        }
                    }
                },
                {
                    //same idea for the number of spaces
                    $expr: {
                        $regexMatch: {
                            input: { $toString: "$space" },
                            regex: safe,
                            options: "i"
                        }
                    }
                }
            ]
        }).toArray();

        res.json(results);
    } catch (err) {
        res.status(500).json({ error: "Search failed" });
    }
});

// GET /teachers - list all teachers (used for the front-end dropdown)
app.get("/teachers", async function(req, res) {
    try {
        const teachers = await db.collection("teachers").find({}).toArray();
        res.json(teachers);
    } catch (err) {
        res.status(500).json({ error: "Could not fetch teachers" });
    }
});

// GET /teachers/:id/lessons - all lessons taught by one teacher
app.get("/teachers/:id/lessons", async function(req, res) {
    try {
        // find the teacher by their _id
        const teacher = await db.collection("teachers")
            .findOne({ _id: new ObjectId(req.params.id) });

        if (!teacher) {
            return res.status(404).json({ error: "Teacher not found" });
        }
        
        // lessonsIDs are stored as text, so convert each one to an ObjectId
        const ids = teacher.lessonIDs.map(id => new ObjectId(id));

        // $in matches every lesson whose __id is in that list
        const lessons = await db.collection("lessons")
            .find({ _id: { $in: ids } })
            .toArray();

        res.json(lessons);
    } catch (err) {
        res.status(500).json({ error: "Could not fetch teacher's lessons" });
    }
});

// --------Start the server----------------
// Connect to the database first, then start the server
// so no requests arrive before the database is ready
async function startServer() {
    await client.connect();
    db = client.db("afterschool");
    console.log("Connected to MongoDB");

    // Render sets PORT itself; locally we fall back to 3000
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, function() {
        console.log("App started on port " + PORT);
    });
}

startServer();