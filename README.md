# SQL Worksheet Lab

A free SQL learning and practice website for students. This portable project is based on the working public SQL Worksheet Lab. It includes all application source files and the real SQLite WebAssembly database engine; no cloud database credentials are required.

## Quick start on Windows

1. Extract the ZIP file to a folder, for example `C:\\Projects\\SQL-Worksheet-Lab`.
2. Install Python 3 if it is not already installed. Check in Command Prompt with `python --version` or `py -3 --version`.
3. Open the extracted folder in VS Code (File > Open Folder).
4. Double-click `start.bat` or open the VS Code terminal and run:

   ```powershell
   python server.py
   ```

   If Windows uses the Python launcher instead, run `py -3 server.py`.
5. Open **http://127.0.0.1:8000/** in Chrome, Edge or Firefox.
6. Keep the terminal open while using the website. Press Ctrl+C to stop it.

If port 8000 is occupied, run `python server.py --port 8001` and open http://127.0.0.1:8001/.

On macOS/Linux, use `python3 server.py` or `./start.sh`.

**Do not open index.html directly by double-clicking the file.** A local HTTP server is required so the browser can load the worker and WebAssembly assets correctly.

## What is included

```text
SQL-Worksheet-Lab/
├── index.html                Page structure and accessibility
├── styles.css                Responsive styling and dark mode
├── app.js                    Editor, dataset explorer, results, exercises and CSV
├── worker.js                 Background SQL execution and answer comparison
├── data.js                   Sample schemas, data and practice exercises
├── vendor/
│   ├── sql-wasm.js           sql.js runtime (1.17.0)
│   ├── sql-wasm.wasm         SQLite compiled to WebAssembly
│   └── LICENSE               Third-party license (preserve this file)
├── server.py                 Local HTTP server (Python standard library)
├── start.bat                 Windows launcher
├── start.sh                  macOS / Linux launcher
├── tests/
│   └── test_sql.cjs           Automated SQL worker tests (optional Node.js)
└── README.md                 Setup, testing and deployment instructions
```

## Try your first query

Choose the **University** dataset and copy this query into the worksheet:

```sql
SELECT name, department, marks
FROM students
WHERE marks >= 85
ORDER BY marks DESC;
```

Press **Run query** or Ctrl+Enter. The result contains five sample students.

Try a JOIN:

```sql
SELECT s.name, c.course_name, e.grade
FROM enrollments e
JOIN students s ON s.student_id = e.student_id
JOIN courses c ON c.course_id = e.course_id;
```

You can create your own table in the blank database, then insert, update, delete and select rows. The dataset reset button restores the original sample data.

## Architecture

Browser UI (HTML/CSS/JavaScript) -> Web Worker -> SQLite (WebAssembly) -> query result table.

The query engine runs on the student's device, not on a central database server. The sample data is fictional. In-memory table changes are temporary; switching datasets, reloading or resetting may discard them. Browser-local query history and exercise progress may remain on that device. SQLite syntax is used; Snowflake, MySQL and PostgreSQL-specific commands may differ. Query execution is time-limited and displayed results are capped at 1,000 rows.

## Optional automated tests

Install Node.js if you want to run the tests. No npm installation is needed; the SQL engine is bundled.

```powershell
node tests/test_sql.cjs
```

The tests exercise the same worker and database engine as the website, including filtering, grouping, joins, data modification, answer checking, switching datasets, error handling and result limiting.

## Publish independently for all students

The local Python server is intended for development, not for public production hosting. To host the site independently, upload the static website files to your static hosting provider:

- `index.html`
- `styles.css`
- `app.js`
- `worker.js`
- `data.js`
- `vendor/` (all contents, including the license)

Keep the file paths unchanged. Use HTTPS and ensure the host serves `.wasm` as `application/wasm`. You can use a Git-based static hosting service or an object-storage/CDN combination such as AWS S3 and CloudFront. Hosting terms and prices depend on the provider. Use a public URL and test from a fresh browser before sharing. Do not publish the development server or test scripts.

The existing hosted version remains available at:
https://sql-worksheet-lab.manoharmanoj514.chatgpt.site

## Future extensions

The current edition is a complete runnable browser-based playground with exercises and SQL reference. User accounts, an administrator dashboard, full courses, centralized student analytics, and server-based database dialects are not yet implemented. Add those only if needed; they introduce extra hosting, security and privacy considerations.
