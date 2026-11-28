const express = require("express");
const cors = require("cors");
const path = require("path");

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

var lessons = [
    {
        id: 1,
        topic: "Mathematics",
        location: "Hendon",
        price: 10,
        space: 5,
        icon: "fa-solid fa-calculator",
        image: "math1.jpg"
    },
    {
        id: 2,
        topic: "Art and Drawing",
        location: "Colindale",
        price: 8,
        space: 5,
        icon: "fa-solid fa-palette",
        image: "art1.jpg"
    },
    {
        id: 3,
        topic: "Football",
        location: "Brent Cross",
        price: 12,
        space: 5,
        icon: "fa-solid fa-futbol",
        image: "football1.jpg"
    },
    {
        id: 4,
        topic: "Music",
        location: "Hendon",
        price: 15,
        space: 5,
        icon: "fa-solid fa-music",
        image: "music1.jpg"
    },
    {
        id: 5,
        topic: "Science",
        location: "Edgware",
        price: 10,
        space: 5,
        icon: "fa-solid fa-flask",
        image: "science1.jpg"
    },
    {
        id: 6,
        topic: "Coding",
        location: "Colindale",
        price: 18,
        space: 5,
        icon: "fa-solid fa-laptop-code",
        image: "code1.jpg"
    },
    {
        id: 7,
        topic: "Dance",
        location: "Finchley",
        price: 9,
        space: 5,
        icon: "fa-solid fa-person",
        image: "dance1.jpg"
    },
    {
        id: 8,
        topic: "Swimming",
        location: "Hendon",
        price: 14,
        space: 5,
        icon: "fa-solid fa-person-swimming",
        image: "swim1.jpg"
    },
    {
        id: 9,
        topic: "Drama",
        location: "Edgware",
        price: 11,
        space: 5,
        icon: "fa-solid fa-masks-theater",
        image: "drama1.jpg"
    },
    {
        id: 10,
        topic: "Chess",
        location: "Finchley",
        price: 7,
        space: 5,
        icon: "fa-solid fa-chess",
        image: "chess1.jpg"
    }
];

// GET /lessons - return all lessons as JSON
app.get("/lessons", function(req, res) {
    res.json(lessons);
});

// Render chooses the port, so use theirs if it exists
const PORT = process.env.PORT || 3000;
app.listen(PORT, function() {
    console.log("App started on port " + PORT);
});