// Marksheet samples go through a Netlify function, which accepts request bodies up to about 6 MB.
const uploadLimit = 4 * 1024 * 1024;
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

export function createPlanner(db, content, fail) {
  const { stories, webinars, letterTemplates } = approvedContent(content);
  const one = async (text, params) => (await db.query(text, params))[0];
  const loadPlan = async id => (await one('select data from student_plans where lead_id = $1', [id]))?.data || {};
  const savePlan = (id, data) => db.query(`insert into student_plans (lead_id, data) values ($1, $2::jsonb)
    on conflict (lead_id) do update set data = excluded.data`, [id, JSON.stringify(data)]);

  return async function planner(request, path, id, jsonBody) {
    const method = request.method;
    if (path === '/api/planner' && method === 'GET') {
      const lead = await one('select name, destinations from leads where id = $1', [id]);
      if (!lead) fail(403, 'Submit your student profile to open the study planner.');
      const file = await one('select filename from marksheets where lead_id = $1', [id]);
      return { body: {
        plan: await loadPlan(id), filename: file?.filename, student: lead.name, destinations: lead.destinations,
        stories, webinars, letterTemplates
      } };
    }
    if (path === '/api/planner' && method === 'POST') {
      const body = await jsonBody(request);
      const data = await loadPlan(id);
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
      await savePlan(id, data);
      return { body: { saved: true } };
    }
    if (path === '/api/planner/marksheet' && method === 'GET') {
      const file = await one(`select filename, content_type, encode(data, 'base64') as data from marksheets where lead_id = $1`, [id]);
      if (!file) fail(404, 'Upload a sample marksheet first.');
      const filename = encodeURIComponent(file.filename).replace(/'/g, '%27');
      return { raw: Buffer.from(file.data, 'base64'), type: 'application/octet-stream',
        headers: { 'Content-Disposition': `attachment; filename*=UTF-8''${filename}` } };
    }
    if (path === '/api/planner/marksheet' && method === 'POST') {
      const type = request.headers.get('content-type');
      if (type === 'application/json') {
        const body = await jsonBody(request);
        if (body.action !== 'remove') fail(400, 'Choose a marksheet to upload or remove.');
        await db.query('delete from marksheets where lead_id = $1', [id]);
        return { body: { removed: true } };
      }
      if (!Object.hasOwn(fileSignatures, type)) fail(415, 'Choose a PDF, PNG, or JPEG sample.');
      let name;
      try {
        name = decodeURIComponent(request.headers.get('x-file-name') || '').trim();
      } catch {
        fail(400, 'Choose a file with a valid name.');
      }
      if (!name || name.length > 150 || /[\\/\x00-\x1f\x7f]/.test(name)) fail(400, 'Choose a file with a valid name.');
      if (Number(request.headers.get('content-length')) > uploadLimit) fail(413, 'Choose a sample smaller than 4 MB.');
      const contents = Buffer.from(await request.arrayBuffer());
      if (contents.length > uploadLimit) fail(413, 'Choose a sample smaller than 4 MB.');
      const signature = fileSignatures[type];
      if (!contents.subarray(0, signature.length).equals(signature)) fail(400, 'The file contents do not match its format.');
      await db.query(`insert into marksheets (lead_id, filename, content_type, data) values ($1, $2, $3, decode($4, 'base64'))
        on conflict (lead_id) do update set filename = excluded.filename, content_type = excluded.content_type, data = excluded.data, created_at = now()`,
      [id, name, type, contents.toString('base64')]);
      return { body: { filename: name } };
    }
    return fail(404, 'We couldn’t find that planner action.');
  };
}
