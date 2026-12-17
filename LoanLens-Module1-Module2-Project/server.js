const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 8000;
const ROOT = __dirname;
const DB_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DB_DIR, 'applicants.json');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8' };

function ensureDatabase() {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, '[]\n');
}
function readApplicants() { ensureDatabase(); return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
function saveApplicants(applicants) {
  ensureDatabase();
  const temporaryFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(temporaryFile, JSON.stringify(applicants, null, 2) + '\n');
  fs.renameSync(temporaryFile, DB_FILE);
}
function respond(response, status, payload) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(payload));
}
function bodyOf(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.on('data', chunk => { body += chunk; if (body.length > 100000) reject(new Error('Request too large')); });
    request.on('end', () => { try { resolve(JSON.parse(body || '{}')); } catch { reject(new Error('Invalid JSON')); } });
  });
}
function isApplicantValid(applicant) {
  const required = ['name', 'age', 'email', 'phone', 'income', 'employment', 'credit', 'existingEmi', 'loanAmount', 'proposedEmi', 'tenure', 'history'];
  return required.every(key => applicant[key] !== undefined && applicant[key] !== '') && Number(applicant.age) >= 21 && Number(applicant.age) <= 70 && Number(applicant.credit) >= 300 && Number(applicant.credit) <= 900;
}

ensureDatabase();
const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  if (url.pathname === '/api/applicants' && request.method === 'GET') return respond(response, 200, readApplicants());
  if (url.pathname === '/api/applicants' && request.method === 'POST') {
    try {
      const applicant = await bodyOf(request);
      if (!isApplicantValid(applicant)) return respond(response, 400, { error: 'Applicant data is incomplete or invalid.' });
      const applicants = readApplicants();
      const record = { id: crypto.randomUUID(), ...applicant, createdAt: new Date().toISOString() };
      applicants.unshift(record); saveApplicants(applicants);
      return respond(response, 201, record);
    } catch (error) { return respond(response, 400, { error: error.message }); }
  }
  if (url.pathname.startsWith('/api/')) return respond(response, 404, { error: 'API endpoint not found.' });

  const requested = url.pathname === '/' ? '/index.html' : url.pathname;
  const filePath = path.resolve(ROOT, `.${requested}`);
  if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) { response.writeHead(404); return response.end('Not found'); }
  response.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(response);
});
server.listen(PORT, '127.0.0.1', () => console.log(`LoanLens running at http://127.0.0.1:${PORT}`));
