const DATASETS = {
  campus: {
    name: "University", description: "Explore students, courses and enrollments.", 
    sql: `CREATE TABLE students (student_id INTEGER PRIMARY KEY, name TEXT NOT NULL, department TEXT, semester INTEGER, marks INTEGER);
INSERT INTO students VALUES (1,'Aarav Sharma','CSE',3,88),(2,'Ananya Patel','IT',3,92),(3,'Rohan Deshmukh','CSE',5,76),(4,'Priya Singh','AIML',3,95),(5,'Vikram Joshi','CSE',5,81),(6,'Sneha Rao','IT',3,84),(7,'Ishaan Gupta','AIML',5,79),(8,'Meera Kulkarni','CSE',3,90),(9,'Arjun Mehta','IT',5,67),(10,'Diya Nair','AIML',3,87);
CREATE TABLE courses (course_id INTEGER PRIMARY KEY, course_name TEXT, credits INTEGER, department TEXT);
INSERT INTO courses VALUES (101,'Database Systems',4,'CSE'),(102,'Data Structures',4,'CSE'),(103,'Machine Learning',3,'AIML'),(104,'Web Development',3,'IT'),(105,'Computer Networks',4,'IT');
CREATE TABLE enrollments (enrollment_id INTEGER PRIMARY KEY, student_id INTEGER REFERENCES students(student_id), course_id INTEGER REFERENCES courses(course_id), grade TEXT);
INSERT INTO enrollments VALUES (1,1,101,'A'),(2,1,102,'B'),(3,2,104,'A'),(4,3,101,'B'),(5,4,103,'A'),(6,5,102,'B'),(7,6,105,'A'),(8,7,103,'B'),(9,8,101,'A'),(10,9,104,'C'),(11,10,103,'A'),(12,8,102,'A');`,
    starter: "-- Find students scoring 80 or above\nSELECT student_id, name, department, marks\nFROM students\nWHERE marks >= 80\nORDER BY marks DESC;",
    examples: [
      ["Select all students","SELECT * FROM students;"],
      ["Filter with WHERE","SELECT name, marks\nFROM students\nWHERE marks >= 80;"],
      ["Group by department","SELECT department, COUNT(*) AS students,\n       ROUND(AVG(marks), 2) AS avg_marks\nFROM students\nGROUP BY department;"],
      ["Join related tables","SELECT s.name, c.course_name, e.grade\nFROM enrollments e\nJOIN students s ON s.student_id = e.student_id\nJOIN courses c ON c.course_id = e.course_id;"],
      ["Create a table","CREATE TABLE clubs (id INTEGER PRIMARY KEY, name TEXT);\nINSERT INTO clubs VALUES (1, 'Coding Club');\nSELECT * FROM clubs;"],
      ["Rank with windows","SELECT name, department, marks,\n       RANK() OVER (PARTITION BY department ORDER BY marks DESC) AS rank\nFROM students;"]
    ],
    challenges: [
      {name:"Your first SELECT",level:"Beginner",prompt:"Return all columns and rows from the students table.",starter:"-- Retrieve all students\nSELECT ",hint:"Use SELECT * FROM the table name.",solution:"SELECT * FROM students;"},
      {name:"Filter the toppers",level:"Beginner",prompt:"Show the name and marks of students scoring at least 85.",starter:"SELECT name, marks\nFROM students\n-- Add a WHERE clause here",hint:"Use WHERE marks >= 85.",solution:"SELECT name, marks FROM students WHERE marks >= 85;"},
      {name:"Sort by scores",level:"Beginner",prompt:"Return name and marks, ordered from highest to lowest marks.",starter:"SELECT name, marks\nFROM students",hint:"Use ORDER BY marks DESC.",solution:"SELECT name, marks FROM students ORDER BY marks DESC;",ordered:true},
      {name:"Count by department",level:"Intermediate",prompt:"Return each department and its total number of students.",starter:"SELECT department,\nFROM students",hint:"Use COUNT(*) and GROUP BY department.",solution:"SELECT department, COUNT(*) FROM students GROUP BY department;"},
      {name:"Join the courses",level:"Intermediate",prompt:"Return the student name and course name for every enrollment.",starter:"-- Join students, enrollments and courses\nSELECT ",hint:"Join enrollments to students on student_id, then courses on course_id.",solution:"SELECT s.name,c.course_name FROM enrollments e JOIN students s ON e.student_id=s.student_id JOIN courses c ON e.course_id=c.course_id;"},
      {name:"Above average",level:"Advanced",prompt:"Return the name and marks of students scoring above the overall average.",starter:"SELECT name, marks\nFROM students\nWHERE marks > ",hint:"Use a subquery: (SELECT AVG(marks) FROM students).",solution:"SELECT name,marks FROM students WHERE marks > (SELECT AVG(marks) FROM students);"}
    ]
  },
  retail: {
    name:"Retail store",description:"Practice analytics using customers, products and orders.",
    sql:`CREATE TABLE customers (customer_id INTEGER PRIMARY KEY, name TEXT, city TEXT);
INSERT INTO customers VALUES (1,'Riya Shah','Nagpur'),(2,'Amit Patil','Pune'),(3,'Kabir Jain','Mumbai'),(4,'Neha Gupta','Nagpur'),(5,'Sara Khan','Pune');
CREATE TABLE products (product_id INTEGER PRIMARY KEY, product_name TEXT, category TEXT, price REAL);
INSERT INTO products VALUES (1,'Notebook','Stationery',80),(2,'Pen set','Stationery',120),(3,'USB drive','Electronics',650),(4,'Keyboard','Electronics',1200),(5,'Backpack','Accessories',950);
CREATE TABLE orders (order_id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers(customer_id), product_id INTEGER REFERENCES products(product_id), quantity INTEGER, order_date TEXT);
INSERT INTO orders VALUES (1,1,1,3,'2026-10-01'),(2,2,3,2,'2026-10-02'),(3,3,4,1,'2026-10-02'),(4,1,2,2,'2026-10-04'),(5,4,5,1,'2026-10-05'),(6,5,3,1,'2026-10-06'),(7,2,1,5,'2026-10-07'),(8,3,2,3,'2026-10-08');`,
    starter:"-- Explore product revenue\nSELECT p.product_name, SUM(o.quantity * p.price) AS revenue\nFROM orders o\nJOIN products p ON o.product_id = p.product_id\nGROUP BY p.product_name\nORDER BY revenue DESC;",
    examples:[["All products","SELECT * FROM products;"],["Filter price","SELECT product_name, price FROM products WHERE price > 500;"],["Sales revenue","SELECT SUM(o.quantity * p.price) AS revenue FROM orders o JOIN products p ON o.product_id=p.product_id;"],["Orders by customer","SELECT c.name, COUNT(*) AS orders FROM customers c JOIN orders o ON c.customer_id=o.customer_id GROUP BY c.name;"]],
    challenges:[{name:"Affordable products",level:"Beginner",prompt:"Return product_name and price for products costing no more than 500.",starter:"SELECT product_name, price\nFROM products",hint:"Filter with WHERE price <= 500.",solution:"SELECT product_name, price FROM products WHERE price <= 500;"},{name:"Category counts",level:"Intermediate",prompt:"Return each category and its product count.",starter:"SELECT category,\nFROM products",hint:"Use COUNT(*) and GROUP BY category.",solution:"SELECT category, COUNT(*) FROM products GROUP BY category;"},{name:"Total revenue",level:"Intermediate",prompt:"Return the total revenue from all orders (price multiplied by quantity).",starter:"SELECT \nFROM orders o\nJOIN products p ON o.product_id = p.product_id",hint:"SUM(o.quantity * p.price) will calculate total revenue.",solution:"SELECT SUM(o.quantity*p.price) FROM orders o JOIN products p ON o.product_id=p.product_id;"}]
  },
  empty:{name:"Blank database",description:"Build your own tables from scratch.",sql:"",starter:"-- Create your first table\nCREATE TABLE records (id INTEGER PRIMARY KEY, name TEXT);\nINSERT INTO records VALUES (1, 'Hello SQL');\nSELECT * FROM records;",examples:[["Create and insert","CREATE TABLE records (id INTEGER PRIMARY KEY, name TEXT);\nINSERT INTO records VALUES (1, 'Hello SQL');\nSELECT * FROM records;"]],challenges:[]}
};
