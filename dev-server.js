// Local test server that behaves like Vercel: serves the site and the /api functions.
// Run:  ADMIN_PASSWORD=choose-a-password node dev-server.js   then open http://localhost:3000
const http = require("http");
const fs = require("fs");
const path = require("path");

const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };
const port = process.env.PORT || 3000;

http.createServer((req, res) => {
  const pathname = new URL(req.url, "http://x").pathname;

  if (pathname.startsWith("/api/")) {
    const file = path.join(__dirname, "api", path.basename(pathname) + ".js");
    if (!fs.existsSync(file) || path.basename(pathname).startsWith("_")) { res.statusCode = 404; return res.end("Not found"); }
    let raw = "";
    req.on("data", c => (raw += c));
    req.on("end", () => {
      try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = {}; }
      res.status = code => { res.statusCode = code; return res; };
      res.json = obj => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(obj)); };
      require(file)(req, res);
    });
    return;
  }

  const name = pathname === "/" ? "index.html" : path.basename(pathname);
  const file = path.join(__dirname, name);
  if (!fs.existsSync(file) || !types[path.extname(file)]) { res.statusCode = 404; return res.end("Not found"); }
  res.setHeader("Content-Type", types[path.extname(file)]);
  fs.createReadStream(file).pipe(res);
}).listen(port, () => console.log(`http://localhost:${port}`));
