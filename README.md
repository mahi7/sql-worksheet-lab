# SQL Worksheet Lab

Free browser-based SQL learning website for students. The course contains eight modules and 45 lessons, each with a runnable example and practical exercise.

## Run on Windows in Visual Studio Code

1. Extract the ZIP file.
2. Open Visual Studio Code, then **File > Open Folder**. Select the extracted `SQL-Worksheet-Lab` folder (the folder containing `index.html`).
3. Open **Terminal > New Terminal**.
4. Run this command (Python 3 must be installed):

   ```powershell
   py -m http.server 5500 --bind 127.0.0.1
   ```

   If the Python launcher `py` is unavailable, use `python -m http.server 5500 --bind 127.0.0.1`.

5. Open http://127.0.0.1:5500/ in your browser. The SQL Course tab opens first.
6. Stop the server with Ctrl+C in the terminal when finished.

You can also double-click `start-windows.bat` to start the server, use the included **Tasks: Run Task > Start SQL Worksheet Lab (Windows)** in VS Code, or use the Live Server extension on `index.html`.

Do not just double-click index.html: the browser needs HTTP to load the SQLite Web Worker and WebAssembly files.

## Project structure

- `index.html` - application interface and navigation
- `styles.css` - responsive layout and theme
- `app.js` - playground, practice and reference functionality
- `data.js` - university and retail sample datasets
- `worker.js` - playground SQLite execution and answer checking
- `course-data.js` - original 45-lesson curriculum, examples and exercises
- `course.js` - course navigation, editor, results and progress
- `course-worker.js` - independent SQLite execution for lessons
- `vendor/` - bundled sql.js JavaScript engine, WebAssembly file and license
- `tests/course-test.cjs` - automated course SQL checks (Node.js optional)

## Test the course (optional)

With Node.js 18+ installed:

```powershell
node tests/course-test.cjs
```

No npm install, database setup or API key is needed. Course examples use an isolated, fresh SQLite database on each run. Progress and query history are browser-local. SQLite does not implement server-level GRANT and REVOKE, so those concepts are explained theoretically.

## Publish a static copy

Upload the contents of this folder to an authorized GitHub repository, then use the repository's GitHub Pages settings to publish from the root of the chosen branch. Keep the `vendor` directory and both worker files alongside `index.html`. This copy does not contain account credentials, deployment tokens, or the hosted site's private configuration. Hosting it elsewhere is a separate deployment from the existing website.
