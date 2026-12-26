// Emails booking requests from kainoabrabo.com/book/ to TO.
// This runs in Google Apps Script, not on the site. After editing, paste it
// into the Apps Script project and deploy a new version (see CLAUDE.md).

const TO = 'brabo.kainoa@gmail.com';
const MAX_PER_HOUR = 20; // Stops a spam burst using up Google's daily email quota.
const METHODS = { call: 'Call', email: 'Email', text: 'Text' };

function doPost(e) {
  try {
    const p = (e && e.parameter) || {};
    // Honeypot: people never see this field. Answer as if it worked.
    if (p.website) return reply({ ok: true });

    const request = readRequest(p);
    if (!request) return reply({ ok: false, error: 'invalid' });
    if (!underLimit()) return reply({ ok: false, error: 'busy' });

    const message = {
      to: TO,
      subject: `Booking request: ${request.name}, ${request.date} ${request.time}`,
      body: [
        `Name: ${request.name}`,
        `Date: ${request.date}`,
        `Time: ${request.time} (${request.zone || 'time zone not given'})`,
        `Method: ${METHODS[request.method]}`,
        `Contact: ${request.contact}`,
        '',
        'What they need:',
        request.message || '(left blank)',
      ].join('\n'),
    };
    if (request.method === 'email') message.replyTo = request.contact;
    MailApp.sendEmail(message);
    return reply({ ok: true });
  } catch (err) {
    console.error(err);
    return reply({ ok: false, error: 'failed' });
  }
}

// Returns the cleaned request, or null if a required value is missing or wrong.
function readRequest(p) {
  const line = (value, max) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
  const r = {
    name: line(p.name, 100),
    date: line(p.date, 10),
    time: line(p.time, 5),
    zone: line(p.zone, 60),
    method: line(p.method, 5),
    contact: line(p.method === 'email' ? p.email : p.phone, 200),
    message: String(p.message || '').trim().slice(0, 2000),
  };
  if (!r.name || !Object.keys(METHODS).includes(r.method)) return null;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)) return null;
  if (!isBookable(r.date)) return null;
  if (r.method === 'email') {
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(r.contact)) return null;
  } else if (!/^[\d\s()+.-]+$/.test(r.contact) || r.contact.replace(/\D/g, '').length < 7) {
    return null;
  }
  return r;
}

// A real date, from yesterday (the visitor may be behind UTC) to a year out.
function isBookable(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const day = new Date(`${date}T00:00:00Z`);
  if (isNaN(day) || day.toISOString().slice(0, 10) !== date) return false;
  const days = (day - Date.now()) / 86400000;
  return days > -2 && days < 367;
}

function underLimit() {
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    const cache = CacheService.getScriptCache();
    const key = `sent-${Math.floor(Date.now() / 3600000)}`;
    const count = Number(cache.get(key)) || 0;
    if (count >= MAX_PER_HOUR) return false;
    cache.put(key, String(count + 1), 3600);
    return true;
  } finally {
    lock.releaseLock();
  }
}

function reply(result) {
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
