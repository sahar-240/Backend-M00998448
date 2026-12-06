# CST3144-Full Stack Development
# Website name: AfterSchool+
# Name: Sahar Saleh - M00998448

Web application where parents and students can browse and book after school clubs.
Front-end: Vue.js
Back-end: Express.js on Node.js
Database: MongoDB Atlas

## Links
**Vue.js App**
- Github repository: https://github.com/sahar-240/CST3144-Frontend
- Github Pages: https://sahar-240.github.io/CST3144-Frontend/

**Express.js App**
- Github repository: https://github.com/sahar-240/Backend-M00998448
- Render route returning all the lessons: https://backend-m00998448.onrender.com/lessons

Render server is on free plan and first request can take a minute to run.

# Features
- Lesson lists with images, sorting: topic, location, price or spaces, ascending or descending
- Add to cart. remove from cart, spaces update as lessons are added or removed
- Checkout with name (letters only) and phone (numbers only) validation
- Orders saved to mongodb, lesson spaces updated after each order
- Search (done in the back-end), view lessons by teacher
- Enrolment route showing how many spaces have been bought for a lesson

# REST API
Method| Route| Purpose
|GET|/lessons| All lessons|
|POST|/orders| Save a new order|
|PUT|/lessons/:id| Update any attribute of a lesson|
|GET|/search?q=...|Search topic, location, price and spaces|
|GET|/teachers|All teachers|
|GET|/teachers/:id/lessons| Lessons taught by one teacher|
|GET|/enrolment/:lessonid| Spaces already purchased for a lesson|
|GET|/images/:file| Lesson images (404 message if it is missing)|

# Middleware
- Logger: prints the time, method and URL of every request
- Static file middleware: serves lesson images, or "Image not found"

# Database (MongoDB Atlas, database: afterschool)
Collections: lessons, orders, teachers (exported copies are in the submission).

# Running the back-end locally
1) npm.cmd install
2) create a env. file containing MONGO_URI=<your Atlas connection string>
3) npm.cmd run dev


