const uploadLimit = 5 * 1024 * 1024;
const planningFields = ['destination', 'university', 'programme', 'intake', 'grades', 'english', 'admission'];
const fileSignatures = {
  'application/pdf': Buffer.from('%PDF-'),
  'image/png': Buffer.from('89504e470d0a1a0a', 'hex'),
  'image/jpeg': Buffer.from('ffd8ff', 'hex')
};

function approvedContent(content) {
  const text = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
  const stories = Array.isArray(content?.alumni) ? content.alumni.slice(0, 16).map(story => ({
    title: text(story?.title, 120), name: text(story?.name, 100), story: text(story?.story, 1500)
  })).filter(story => story.title && story.name && story.story) : [];
  const webinars = Array.isArray(content?.webinars) ? content.webinars.slice(0, 16).map(event => ({
    id: text(event?.id, 80), title: text(event?.title, 120), starts: text(event?.starts, 40)
  })).filter(event => /^[a-z0-9-]+$/.test(event.id) && event.title && Number.isFinite(Date.parse(event.starts))) : [];
  const letterTemplates = Array.isArray(content?.letterTemplates) ? content.letterTemplates.slice(0, 16).map(item => ({
    university: text(item?.university, 150), body: text(item?.body, 3000)
  })).filter(item => item.university && item.body) : [];
  return { stories, webinars, letterTemplates };
}

export function createPlanner(db, content) {
  const { stories, webinars, letterTemplates } = approvedContent(content);
  db.exec(`
    CREATE TABLE IF NOT EXISTS student_plans (
      lead_id TEXT PRIMARY KEY REFERENCES leads(id), data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS marksheets (
      lead_id TEXT PRIMARY KEY REFERENCES leads(id), filename TEXT NOT NULL, data BLOB NOT NULL
    );
  `);

  const fileName = db.prepare('SELECT filename FROM marksheets WHERE lead_id = ?');
  const savedPlan = db.prepare('SELECT data FROM student_plans WHERE lead_id = ?');
  const studentProfile = db.prepare('SELECT profile FROM leads WHERE id = ?');
  const savePlan = db.prepare(`INSERT INTO student_plans (lead_id, data) VALUES (?, ?)
    ON CONFLICT (lead_id) DO UPDATE SET data = excluded.data`);
  const saveFile = db.prepare(`INSERT INTO marksheets (lead_id, filename, data) VALUES (?, ?, ?)
    ON CONFLICT (lead_id) DO UPDATE SET filename = excluded.filename, data = excluded.data`);

  return async function planner(req, res, path, session, { fail, send, jsonBody, bytes }) {
    const id = session.lead;
    if (!id) fail(403, 'Submit your student profile to open the study planner.');
    if (path === '/api/planner' && req.method === 'GET') {
      const profile = JSON.parse(studentProfile.get(id).profile);
      const plan = JSON.parse(savedPlan.get(id)?.data || '{}');
      return send(res, {
        plan, filename: fileName.get(id)?.filename, student: profile.name, destinations: profile.destinations,
        stories, webinars, letterTemplates
      });
    }
    if (path === '/api/planner' && req.method === 'POST') {
      const body = await jsonBody(req);
      const data = JSON.parse(savedPlan.get(id)?.data || '{}');
      if (body.section === 'profile') {
        if (planningFields.some(field => typeof body[field] !== 'string' || body[field].length > 160)) {
          fail(400, 'Keep each profile answer under 160 characters.');
        }
        data.profile = Object.fromEntries(planningFields.map(field => [field, body[field].trim()]));
      } else if (body.section === 'parent') {
        const contact = typeof body.contact === 'string' ? body.contact.trim() : '';
        if (contact && (!/^[6-9]\d{9}$/.test(contact) || body.allowed !== true)) {
          fail(400, 'Enter a parent’s 10-digit mobile number and confirm permission.');
        }
        data.parent = contact;
      } else if (body.section === 'webinar') {
        if (body.event !== 'interest' && !webinars.some(event => event.id === body.event && Date.parse(event.starts) > Date.now())) {
          fail(400, 'Choose an upcoming session or register your interest.');
        }
        data.events = [...new Set([...(data.events || []), body.event])];
      } else {
        fail(400, 'Choose a section of the study planner.');
      }
      savePlan.run(id, JSON.stringify(data));
      return send(res, { saved: true });
    }
    if (path === '/api/planner/marksheet' && req.method === 'GET') {
      const document = db.prepare('SELECT filename, data FROM marksheets WHERE lead_id = ?').get(id);
      if (!document) fail(404, 'Upload a sample marksheet first.');
      const filename = encodeURIComponent(document.filename).replace(/'/g, '%27');
      res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${filename}`);
      return send(res, document.data, 'application/octet-stream');
    }
    if (path === '/api/planner/marksheet' && req.method === 'POST') {
      if (req.headers['content-type'] === 'application/json') {
        const body = await jsonBody(req);
        if (body.action !== 'remove') fail(400, 'Choose a marksheet to upload or remove.');
        db.prepare('DELETE FROM marksheets WHERE lead_id = ?').run(id);
        return send(res, { removed: true });
      }
      const type = req.headers['content-type'];
      if (!Object.hasOwn(fileSignatures, type)) fail(415, 'Choose a PDF, PNG, or JPEG sample.');
      let name;
      try {
        name = decodeURIComponent(req.headers['x-file-name'] || '').trim();
      } catch {
        fail(400, 'Choose a file with a valid name.');
      }
      if (!name || name.length > 150 || /[\\/\x00-\x1f\x7f]/.test(name)) fail(400, 'Choose a file with a valid name.');
      const contents = await bytes(req, uploadLimit, 'Choose a sample smaller than 5 MB.');
      const signature = fileSignatures[type];
      if (!contents.subarray(0, signature.length).equals(signature)) fail(400, 'The file contents do not match its format.');
      saveFile.run(id, name, contents);
      return send(res, { filename: name });
    }
    fail(404, 'We couldn’t find that planner action.');
  };
}
