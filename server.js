import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';

const port = process.env.PORT || 3000;
const root = process.cwd();

// Simple file-based storage for contacts
const dataDir = path.join(root, 'data');
const contactsFile = path.join(dataDir, 'contacts.json');

function ensureDataDir() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
}

function getContacts() {
  ensureDataDir();
  if (fs.existsSync(contactsFile)) {
    try {
      return JSON.parse(fs.readFileSync(contactsFile, 'utf8')) || [];
    } catch (e) {
      return [];
    }
  }
  return [];
}

function saveContact(contact) {
  ensureDataDir();
  const contacts = getContacts();
  contacts.push({ ...contact, received: new Date().toISOString(), id: contacts.length + 1 });
  fs.writeFileSync(contactsFile, JSON.stringify(contacts, null, 2));
}

// Email transporter (uses environment variables or local fallback)
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'localhost',
  port: process.env.EMAIL_PORT || 1025,
  secure: process.env.EMAIL_SECURE === 'true',
  auth: process.env.EMAIL_USER ? { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS } : undefined
});

const mime = {
  '.html':'text/html','.css':'text/css','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg',
  '.svg':'image/svg+xml','.json':'application/json'
};

const server = http.createServer((req,res)=>{
  try{
    let reqPath = decodeURIComponent(new URL(req.url, `http://localhost`).pathname);
    if(reqPath === '/') reqPath = '/index.html';

    // Simple API: accept contact form POSTs at /api/contact
    if(req.method === 'POST' && reqPath === '/api/contact'){
      let body = '';
      req.on('data', chunk => { body += chunk; if(body.length > 1e6) req.destroy(); });
      req.on('end', async ()=>{
        try{
          const data = JSON.parse(body || '{}');
          const { name, email, message } = data;
          if(!name || !email || !message) throw new Error('Missing fields');
          
          // Save contact to JSON file
          saveContact({ name, email, message });
          
          // Send email confirmation to site admin (optional, if EMAIL_ADMIN set)
          if(process.env.EMAIL_ADMIN && process.env.EMAIL_PASS){
            try{
              await transporter.sendMail({
                from: email,
                to: process.env.EMAIL_ADMIN,
                subject: `New contact from ${name}`,
                text: `Name: ${name}\nEmail: ${email}\nMessage: ${message}`
              });
            }catch(emailErr){
              console.log('Email send skipped:', emailErr.message);
            }
          }
          
          res.writeHead(201, {'Content-Type':'application/json'});
          res.end(JSON.stringify({ status: 'ok' }));
        }catch(err){
          res.writeHead(400, {'Content-Type':'application/json'});
          res.end(JSON.stringify({ status: 'error', message: err.message || 'Invalid data' }));
        }
      });
      return;
    }

    const filePath = path.join(root, reqPath);
    if(!filePath.startsWith(root)) return res.writeHead(403).end('Forbidden');
    if(fs.existsSync(filePath) && fs.statSync(filePath).isFile()){
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {'Content-Type': mime[ext] || 'application/octet-stream'});
      fs.createReadStream(filePath).pipe(res);
    } else {
      res.writeHead(404, {'Content-Type':'text/plain'});
      res.end('Not found');
    }
  }catch(err){
    res.writeHead(500,{'Content-Type':'text/plain'});
    res.end('Server error');
  }
});

server.listen(port, ()=> console.log(`Server running at http://localhost:${port}`));
