const Busboy = require('busboy');
const { createClient } = require('@supabase/supabase-js');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const PROJECT_REF = process.env.SUPABASE_PROJECT_REF || 'szxgshwkpgnbnmvszney';
const BUCKET = process.env.SUPABASE_BUCKET || 'conextid-uploads';

// S3-compatible (Supabase S3 API)
const S3_ENDPOINT = process.env.SUPABASE_S3_ENDPOINT; // e.g., https://<ref>.storage.supabase.co/storage/v1/s3
const S3_REGION = process.env.S3_REGION || 'ap-southeast-1';
const S3_ACCESS_KEY_ID = process.env.S3_ACCESS_KEY_ID;
const S3_SECRET_ACCESS_KEY = process.env.S3_SECRET_ACCESS_KEY;

function parseMultipart(event) {
  return new Promise((resolve, reject) => {
    const headers = event.headers || {};
    const contentType = headers['content-type'] || headers['Content-Type'];
    if (!contentType || !contentType.includes('multipart/form-data')) {
      return reject(new Error('Invalid content-type; expected multipart/form-data'));
    }
    const bb = Busboy({ headers: { 'content-type': contentType } });
    const fields = {};
    const files = [];

    bb.on('file', (name, file, info) => {
      const { filename, mimeType } = info;
      const chunks = [];
      file.on('data', (d) => chunks.push(d));
      file.on('limit', () => {});
      file.on('end', () => {
        files.push({ fieldname: name, filename, mimeType, buffer: Buffer.concat(chunks) });
      });
    });
    bb.on('field', (name, val) => { fields[name] = val; });
    bb.on('error', reject);
    bb.on('finish', () => resolve({ fields, files }));

    const body = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64') : Buffer.from(event.body || '');
    bb.end(body);
  });
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: { 'allow': 'POST' }, body: 'Method Not Allowed' };
  }
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return { statusCode: 500, body: 'Supabase not configured' };
  }

  let parsed;
  try {
    parsed = await parseMultipart(event);
  } catch (err) {
    return { statusCode: 400, body: `Bad Request: ${err.message}` };
  }

  let payload;
  try {
    payload = JSON.parse(parsed.fields.payload || '{}');
  } catch (e) {
    return { statusCode: 400, body: 'Invalid payload JSON' };
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

  // Ensure bucket exists (idempotent)
  try {
    const { data: buckets } = await supabase.storage.listBuckets();
    const exists = (buckets || []).some(b => b.name === BUCKET);
    if (!exists) {
      await supabase.storage.createBucket(BUCKET, { public: false });
    }
  } catch (_) { /* ignore */ }

  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const basePath = `submissions/${ts}`;

  const uploaded = [];
  const useS3 = !!(S3_ENDPOINT && S3_ACCESS_KEY_ID && S3_SECRET_ACCESS_KEY);
  let s3Client;
  if (useS3) {
    s3Client = new S3Client({
      region: S3_REGION,
      endpoint: S3_ENDPOINT,
      forcePathStyle: true,
      credentials: { accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY }
    });
  }

  for (const f of parsed.files) {
    if (!f || !f.filename) continue;
    const safeName = f.filename.replace(/[^A-Za-z0-9._-]/g, '_');
    const path = `${basePath}/${safeName}`;

    if (useS3) {
      try {
        await s3Client.send(new PutObjectCommand({ Bucket: BUCKET, Key: path, Body: f.buffer, ContentType: f.mimeType || 'application/octet-stream' }));
      } catch (e) {
        return { statusCode: 500, body: `S3 upload failed: ${e.message}` };
      }
    } else {
      const { error } = await supabase.storage.from(BUCKET).upload(path, f.buffer, { contentType: f.mimeType || 'application/octet-stream', upsert: true });
      if (error) {
        return { statusCode: 500, body: `Upload failed: ${error.message}` };
      }
    }

    uploaded.push({ bucket: BUCKET, path, filename: f.filename, mimeType: f.mimeType, size: f.buffer.length, via: useS3 ? 's3' : 'storage' });
  }

  // Insert row into submissions table
  const record = {
    subscriber_type: payload.subscriberType || null,
    payload,
    files: uploaded,
    project_ref: PROJECT_REF
  };

  let insertRes;
  try {
    insertRes = await supabase.from('submissions').insert(record).select('*').single();
  } catch (e) {
    return { statusCode: 500, body: `DB insert error: ${e.message}` };
  }
  if (insertRes.error) {
    return { statusCode: 500, body: `DB error: ${insertRes.error.message}` };
  }

  return {
    statusCode: 200,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ok: true, id: insertRes.data.id, uploaded, bucket: BUCKET })
  };
};
