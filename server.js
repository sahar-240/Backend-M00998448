const express = require("express");
const cors = require("cors");
const path = require("path");
const { MongoClient, ObjectId } = require("mongodb");

const app = express();

app.use(express.json());
app.use(cors());

//Logger: print every request, then pass it
app.use(function(req, res, next) {
    console.log(new Date().toISOString() + " " + req.method + " " + req.url);
    next();
}); 

// Static file middleware: send lesson images from the "images" folder
app.use("/images", express.static(path.join(__dirname, "images")));

// If the image wasn't found above, send an error message instead
app.use("/images", function(req, res) {
    res.status(404).send("Image not found");
});


// Connect to MongoDB Atlas using the string from .env
const client = new MongoClient(process.env.MONGO_URI);
let db;

// GET /lessons - return all lessons from the database as JSON
app.get("/lessons", async function(req, res) {
    try {
        const lessons = await db.collection("lessons").find({}).toArray();
        res.json(lessons);
    } catch (err) {
        res.status(500).json({ error: "Could not fetch lessons" });
    }
});

// POST /orders - save a new order to the "orders" collection
app.post("/orders", async function(req, res) {
    try {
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
        const id = new ObjectId(req.params.id);
        const result = await db.collection("lessons").updateOne(
            { _id: id },
            { $set: req.body }
        );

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
        const orders = await db.collection("orders")
            .find({ "lessons.lessonID": lessonId })
            .toArray();

        // Add up the spaces bought for this lesson in each order
        let total = 0;
        orders.forEach(function(order) {
            order.lessons.forEach(function(item) {
                if (item.lessonID === lessonId) {
                    total += item.spaces;
                }
            });
        });

        res.json({ lessonID: lessonId, enrolment: total });
    } catch (err) {
        res.status(500).json({ error: "Could not get enrolment" });
    }
});

// GET /search?q=... - search all lesson fields at once
app.get("/search", async function(req, res) {
    try {
        const q = (req.query.q || "").trim();

        // Escape special regex characters so the text is searched literally
        const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(safe, "i");

        const results = await db.collection("lessons").find({
            $or: [
                { topic: regex },
                { location: regex },
                {
                    $expr: {
                        $regexMatch: {
                            input: { $toString: "$price" },
                            regex: safe,
                            options: "i"
                        }
                    }
                },
                {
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

// GET /teachers - list all teachers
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
        const teacher = await db.collection("teachers")
            .findOne({ _id: new ObjectId(req.params.id) });

        if (!teacher) {
            return res.status(404).json({ error: "Teacher not found" });
        }

        const ids = teacher.lessonIDs.map(id => new ObjectId(id));
        const lessons = await db.collection("lessons")
            .find({ _id: { $in: ids } })
            .toArray();

        res.json(lessons);
    } catch (err) {
        res.status(500).json({ error: "Could not fetch teacher's lessons" });
    }
});


// Connect to the database first, then start the server
async function startServer() {
    await client.connect();
    db = client.db("afterschool");
    console.log("Connected to MongoDB");

    const PORT = process.env.PORT || 3000;
    app.listen(PORT, function() {
        console.log("App started on port " + PORT);
    });
}

startServer();