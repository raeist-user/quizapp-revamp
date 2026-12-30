import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import express, { Router } from 'express';
import bcrypt from 'bcryptjs';
import path from 'node:path';

/* ── db.js ── */
export const connectDB = () => mongoose.connect(process.env.MONGODB_URI);

/* ── models.js ── */
const base = {
  name: { type: String, required: true, trim: true, maxlength: 50 },
  email: { type: String, trim: true, lowercase: true, unique: true, sparse: true },
  username: { type: String, trim: true, lowercase: true, unique: true, sparse: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
};
export const User = mongoose.model('User', new mongoose.Schema({
  ...base,
  role: { type: String, enum: ['student', 'host'], default: 'student' },
  status: { type: String, enum: ['pending', 'approved'], default: 'approved' },
  tags: { type: [String], default: [] },
}));
export const PendingReg = mongoose.model('PendingReg', new mongoose.Schema(base));

/* ── settings-models.js ── */
const sessionSchema = new mongoose.Schema({
  userId:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  date:         { type: Date, default: Date.now },
  score:        { type: Number, default: 0 },
  total:        { type: Number, default: 0 },
  correct:      { type: Number, default: 0 },
  rank:         { type: Number, default: 0 },
  participants: { type: Number, default: 0 },
  fastestMs:    { type: Number, default: null },
});
export const SessionEntry = mongoose.model('SessionEntry', sessionSchema);
const appUsageSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  day:      { type: String, required: true },          // "YYYY-MM-DD" (IST)
  seconds:  { type: Number, default: 0 },
  lastPing: { type: Date, default: null },
  expiresAt:{ type: Date },                            // MongoDB deletes the row after this
});
appUsageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
appUsageSchema.index({ userId: 1, day: 1 }, { unique: true });
appUsageSchema.index({ day: 1, seconds: -1 });
export const AppUsage = mongoose.model('AppUsage', appUsageSchema);
const updateReqSchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  userName:  { type: String },
  type:      { type: String, enum: ['name','username'], required: true },
  newValue:  { type: String, required: true, trim: true },
  status:    { type: String, enum: ['pending','approved','rejected'], default: 'pending' },
  createdAt: { type: Date, default: Date.now },
});
export const UpdateReq = mongoose.model('UpdateReq', updateReqSchema);

/* ── limits.js ── */
const Limit = mongoose.model('Limit', new mongoose.Schema({
  _id: String,
  count: Number,
  expiresAt: { type: Date, expires: 0 },
}));
const DAY = 86400000;
export const ip = req => req.headers['cf-connecting-ip'] || req.ip;
export const count = async key => (await Limit.findOne({ _id: key, expiresAt: { $gt: new Date() } }))?.count || 0;
export async function hit(key, ms = DAY) {
  await Limit.deleteOne({ _id: key, expiresAt: { $lte: new Date() } });
  return (await Limit.findOneAndUpdate({ _id: key },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(Date.now() + ms) } },
    { upsert: true, new: true })).count;
}
export const refund = key => Limit.updateOne({ _id: key }, { $inc: { count: -1 } });
export const lock = key => Limit.updateOne({ _id: key }, { expiresAt: new Date(Date.now() + DAY) });

/* ── auth-middleware.js ── */
export function requireAuth(req, res, next) {
  try {
    req.user = jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET);
    next();
  } catch { res.status(401).json({ error: 'Please log in again' }); }
}

/* ── auth-routes.js ── */
export const auth = Router();
const pub = u => ({ id: u._id, name: u.name, username: u.username || '', email: u.email || '', role: u.role });
const text = v => (typeof v === 'string' ? v.trim() : '');
const run = fn => (req, res) => fn(req, res).catch(() => res.status(500).json({ error: 'Server error. Try again.' }));

const LOCKED = { error: 'Too many wrong attempts. Try again in 24 hours.' };

auth.get('/username/:name', run(async (req, res) => {
  if (await hit('name:' + ip(req), 3600000) > 300) return res.status(429).json({ error: 'Too many checks. Try later.' });
  const username = req.params.name.toLowerCase();
  res.json({ available: !(await User.exists({ username }) || await PendingReg.exists({ username })) });
}));

auth.post('/register', run(async (req, res) => {
  if (await count('login:' + ip(req)) > 10) return res.status(429).json(LOCKED);
  const name = text(req.body.name), username = text(req.body.username).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!name || name.length > 50) return res.status(400).json({ error: 'Enter your full name (up to 50 characters)' });
  if (!/^[a-z0-9_]{3,30}$/.test(username)) return res.status(400).json({ error: 'Username: 3–30 letters, numbers or underscores' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
  if (await User.exists({ username }) || await PendingReg.exists({ username }))
    return res.status(400).json({ error: 'Username already taken' });
  await PendingReg.create({ name, username, password: await bcrypt.hash(password, 10) });
  res.json({ message: 'Request sent. You can log in once your teacher approves it.' });
}));

auth.post('/login', run(async (req, res) => {
  const key = 'login:' + ip(req);
  const attempts = await hit(key); // counted before checking, so parallel guesses cannot slip through
  if (attempts > 11) return res.status(429).json(LOCKED);
  const id = text(req.body.identifier).toLowerCase();
  const query = { $or: [{ username: id }, { email: id }] };
  let user = id && await User.findOne(query);
  const waiting = id && !user && await PendingReg.findOne(query);
  user = user || waiting;
  if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.password)))
  {
    if (attempts < 11) return res.status(400).json({ error: 'Wrong username or password' });
    await lock(key);
    return res.status(429).json(LOCKED);
  }
  await refund(key);
  if (waiting || (user.role !== 'host' && user.status === 'pending'))
    return res.status(403).json({ error: 'Your account is waiting for teacher approval' });
  res.json({ token: jwt.sign(pub(user), process.env.JWT_SECRET, { expiresIn: '7d' }), user: pub(user) });
}));

auth.get('/me', requireAuth, run(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(401).json({ error: 'Account not found' });
  res.json({ user: pub(user) });
}));

/* ── settings-routes.js ── */
export const settings = Router();
const JWT_SECRET = process.env.JWT_SECRET;
const IST_MS = 5.5 * 60 * 60 * 1000;
const USAGE_DAYS = 7;
function usageDay(daysAgo = 0) {
  return new Date(Date.now() + IST_MS - daysAgo * 86400000).toISOString().slice(0, 10);
}
function usageExpiry(day) {
  return new Date(Date.parse(day + 'T00:00:00Z') - IST_MS + USAGE_DAYS * 86400000);
}
settings.get('/sessions', requireAuth, async (req, res) => {
    try {
      const sessions = await SessionEntry.find({ userId: req.user.id }).sort({ date: -1 }).limit(100).lean();
      res.json({ history: sessions.map(s => ({
        date: s.date.toISOString(), score: s.score, total: s.total,
        correct: s.correct, rank: s.rank, participants: s.participants, fastestMs: s.fastestMs ?? null,
      }))});
    } catch (e) {
      console.error('/api/sessions GET error:', e.message);
      res.status(500).json({ error: 'Failed to fetch session history' });
    }
  });
settings.post('/change-password', requireAuth, async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Both passwords required' });
      if (newPassword.length < 6) return res.status(400).json({ error: 'Min 6 characters' });
      const user = await User.findById(req.user.id);
      if (!user || !(await bcrypt.compare(currentPassword, user.password)))
        return res.status(400).json({ error: 'Current password is incorrect' });
      user.password = await bcrypt.hash(newPassword, 10);
      await user.save();
      res.json({ ok: true });
    } catch (e) { res.status(500).json({ error: 'Failed' }); }
  });
settings.post('/update-name', requireAuth, async (req, res) => {
    try {
      const { displayName } = req.body;
      if (!displayName?.trim()) return res.status(400).json({ error: 'Display name required' });
      if (displayName.trim().length > 32) return res.status(400).json({ error: 'Max 32 characters' });

      if (req.user.role === 'host') {
        const user = await User.findByIdAndUpdate(req.user.id, { name: displayName.trim() }, { new: true });
        const token = jwt.sign({ id: user._id, name: user.name, email: user.email || '', username: user.username || '', role: user.role }, JWT_SECRET, { expiresIn: '7d' });
        return res.json({ ok: true, token, user: { id: user._id, name: user.name, email: user.email || '', username: user.username || '', role: user.role } });
      }

      const existing = await UpdateReq.findOne({ userId: req.user.id, type: 'name', status: 'pending' });
      if (existing) {
        existing.newValue = displayName.trim();
        await existing.save();
      } else {
        const u = await User.findById(req.user.id).lean();
        await UpdateReq.create({ userId: req.user.id, userName: u?.name || req.user.name, type: 'name', newValue: displayName.trim() });
      }
      res.json({ ok: true, pending: true, message: 'Name change request submitted — awaiting host approval.' });
    } catch (e) { res.status(500).json({ error: 'Failed' }); }
  });
settings.post('/update-username', requireAuth, async (req, res) => {
    try {
      const { username } = req.body;
      if (!username?.trim()) return res.status(400).json({ error: 'Username required' });
      const uname = username.trim().toLowerCase();
      if (!/^[a-zA-Z0-9_]{3,30}$/.test(uname))
        return res.status(400).json({ error: 'Username must be 3–30 characters: letters, numbers, underscores only' });
      const existing = await User.findOne({ username: uname }).lean();
      if (existing && existing._id.toString() !== req.user.id)
        return res.status(400).json({ error: 'Username already taken' });

      if (req.user.role === 'host') {
        const user = await User.findByIdAndUpdate(req.user.id, { username: uname }, { new: true });
        const token = jwt.sign({ id: user._id, name: user.name, email: user.email || '', username: user.username || '', role: user.role }, JWT_SECRET, { expiresIn: '7d' });
        return res.json({ ok: true, token, user: { id: user._id, name: user.name, email: user.email || '', username: user.username || '', role: user.role } });
      }

      const existingReq = await UpdateReq.findOne({ userId: req.user.id, type: 'username', status: 'pending' });
      if (existingReq) {
        existingReq.newValue = uname;
        await existingReq.save();
      } else {
        const u = await User.findById(req.user.id).lean();
        await UpdateReq.create({ userId: req.user.id, userName: u?.name || req.user.name, type: 'username', newValue: uname });
      }
      res.json({ ok: true, pending: true, message: 'Username change request submitted — awaiting host approval.' });
    } catch (e) {
      if (e.code === 11000) return res.status(400).json({ error: 'Username already taken' });
      res.status(500).json({ error: 'Failed' });
    }
  });
settings.get('/check-username', async (req, res) => {
    try {
      const { username } = req.query;
      if (!username || !/^[a-zA-Z0-9_]{3,30}$/.test(username.trim()))
        return res.json({ available: false });
      const exists = await User.findOne({ username: username.trim().toLowerCase() }).lean();
      res.json({ available: !exists });
    } catch (e) { res.status(500).json({ available: false }); }
  });
settings.get('/usage/me', requireAuth, async (req, res) => {
    try {
      const days = Array.from({ length: USAGE_DAYS }, (_, i) => usageDay(i));
      const rows = await AppUsage.find({ userId: req.user.id, day: { $in: days } }).lean();
      const map = new Map(rows.map(r => [r.day, r.seconds]));
      res.json({ days: days.map(day => ({ day, seconds: Math.round(map.get(day) || 0) })) });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });
settings.post('/usage/ping', requireAuth, async (req, res) => {
    try {
      const userId = new mongoose.Types.ObjectId(req.user.id);
      const now = new Date();
      const gap = { $divide: [{ $subtract: [now, { $ifNull: ['$lastPing', now] }] }, 1000] };
      const add = req.body?.start ? 0 : { $cond: [{ $lte: [gap, 75] }, { $max: [gap, 0] }, 0] };
      const day = usageDay();
      await AppUsage.updateOne(
        { userId, day },
        [{ $set: { seconds: { $add: [{ $ifNull: ['$seconds', 0] }, add] }, lastPing: now, expiresAt: usageExpiry(day) } }],
        { upsert: true }
      );
      res.json({ ok: true });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });


/* ── control panel (copied from routes.js) ── */
const noticeSchema = new mongoose.Schema({
  text:      { type: String, default: '', maxlength: 500 },
  updatedAt: { type: Date, default: Date.now },
});
const Notice = mongoose.model('Notice', noticeSchema);
function requireHost(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorised' });
  try {
    req.user = jwt.verify(auth.slice(7), JWT_SECRET);
    if (req.user.role !== 'host') return res.status(403).json({ error: 'Host access required' });
    next();
  } catch { res.status(401).json({ error: 'Invalid token' }); }
}
const panel = Router();
panel.get('/admin/join-requests', requireHost, async (req, res) => {
    try {
      const reqs = await PendingReg.find().sort({ createdAt: 1 }).lean();
      res.json({ requests: reqs.map(r => ({ id: r._id, name: r.name, email: r.email, username: r.username || '', createdAt: r.createdAt })) });
    } catch (e) { res.status(500).json({ error: 'Failed' }); }
  });
panel.post('/admin/join-requests/:id/approve', requireHost, async (req, res) => {
    try {
      console.log('[approve] DB:', mongoose.connection.db.databaseName);
      const pr = await PendingReg.findById(req.params.id);
      if (!pr) return res.status(404).json({ error: 'Request not found' });
      // Check email conflict only if email was provided
      if (pr.email && await User.findOne({ email: pr.email })) {
        await PendingReg.findByIdAndDelete(pr._id);
        return res.status(400).json({ error: 'Email already registered' });
      }
      const newUserDoc = {
        name: pr.name,
        username: pr.username || undefined,
        password: pr.password,
        role: 'student',
        status: 'approved',
      };
      // Only set email if it was provided — omit entirely to avoid sparse-index conflict
      if (pr.email) newUserDoc.email = pr.email;
      const newUser = await User.create(newUserDoc);
      console.log('[approve] User created:', newUser._id, newUser.email);
      await PendingReg.findByIdAndDelete(pr._id);
      res.json({ ok: true });
    } catch (e) {
      console.error('[approve] Error:', e.message, e.code);
      if (e.code === 11000) return res.status(400).json({ error: 'Username or email conflict' });
      res.status(500).json({ error: 'Failed' });
    }
  });
panel.post('/admin/join-requests/:id/reject', requireHost, async (req, res) => {
    try {
      await PendingReg.findByIdAndDelete(req.params.id);
      res.json({ ok: true });
    } catch (e) { res.status(500).json({ error: 'Failed' }); }
  });
panel.get('/admin/update-requests', requireHost, async (req, res) => {
    try {
      const reqs = await UpdateReq.find({ status: 'pending' }).sort({ createdAt: 1 }).lean();
      res.json({ requests: reqs.map(r => ({ id: r._id, userId: String(r.userId), userName: r.userName || '', type: r.type, newValue: r.newValue, createdAt: r.createdAt })) });
    } catch (e) { res.status(500).json({ error: 'Failed' }); }
  });
panel.post('/admin/update-requests/:id/approve', requireHost, async (req, res) => {
    try {
      const ur = await UpdateReq.findById(req.params.id);
      if (!ur) return res.status(404).json({ error: 'Request not found' });
      const update = ur.type === 'name' ? { name: ur.newValue } : { username: ur.newValue };
      await User.findByIdAndUpdate(ur.userId, update);
      ur.status = 'approved'; await ur.save();
      res.json({ ok: true });
    } catch (e) {
      if (e.code === 11000) return res.status(400).json({ error: 'Username already taken' });
      res.status(500).json({ error: 'Failed' });
    }
  });
panel.post('/admin/update-requests/:id/reject', requireHost, async (req, res) => {
    try {
      await UpdateReq.findByIdAndUpdate(req.params.id, { status: 'rejected' });
      res.json({ ok: true });
    } catch (e) { res.status(500).json({ error: 'Failed' }); }
  });
panel.get('/admin/users', requireHost, async (req, res) => {
    try {
      const users = await User.find().sort({ createdAt: 1 }).select('-password').lean();
      res.json({ users: users.map(u => ({
        id: u._id, name: u.name, email: u.email || '', username: u.username || '',
        role: u.role, status: u.status, createdAt: u.createdAt,
        tags: u.tags || [],
      }))});
    } catch (e) { res.status(500).json({ error: 'Failed' }); }
  });
panel.get('/notice', async (req, res) => {
    try {
      const n = await Notice.findOne().lean();
      res.json({ text: n?.text || '' });
    } catch (e) { res.status(500).json({ error: 'Failed' }); }
  });
panel.post('/notice', requireHost, async (req, res) => {
    try {
      const { text } = req.body;
      await Notice.findOneAndUpdate({}, { text: (text || '').slice(0, 500), updatedAt: new Date() }, { upsert: true });
      res.json({ ok: true });
    } catch (e) { res.status(500).json({ error: 'Failed' }); }
  });
const VALID_TAGS = ['10th'];
function cleanTags(arr) {
  if (!Array.isArray(arr)) return [];
  return [...new Set(arr.map(t => String(t).trim()).filter(t => VALID_TAGS.includes(t)))];
}
panel.delete('/admin/users/:id', requireHost, async (req, res) => {
    try {
      const uid = req.params.id;
      if (uid === req.user.id) return res.status(400).json({ error: 'Cannot delete your own account' });
      const user = await User.findById(uid);
      if (!user) return res.status(404).json({ error: 'User not found' });
      await Promise.all([
        User.findByIdAndDelete(uid),
        UpdateReq.deleteMany({ userId: uid }),
        LeaderboardEntry.deleteMany({ userId: uid }),
        SessionEntry.deleteMany({ userId: uid }),
      ]);
      console.log('[delete-user] Purged user:', uid, user.email);
      res.json({ ok: true });
    } catch (e) {
      console.error('[delete-user] Error:', e.message);
      res.status(500).json({ error: 'Failed to delete user' });
    }
  });
panel.patch('/admin/users/:id/tags', requireHost, async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'User not found' });
      const tags = cleanTags(req.body?.tags);
      const user = await User.findByIdAndUpdate(req.params.id, { tags }, { new: true }).select('-password');
      if (!user) return res.status(404).json({ error: 'User not found' });
      res.json({ ok: true, tags: user.tags || [] });
    } catch (e) { res.status(500).json({ error: 'Failed to update tags' }); }
  });
panel.get('/admin/sessions/:userId', requireHost, async (req, res) => {
    try {
      let uid;
      try { uid = new mongoose.Types.ObjectId(req.params.userId); }
      catch(castErr) { return res.status(400).json({ error: 'Invalid user ID' }); }
      const sessions = await SessionEntry.find({ userId: uid }).sort({ date: -1 }).limit(100).lean();
      res.json({ history: sessions.map(s => ({
        date: s.date.toISOString(), score: s.score, total: s.total,
        correct: s.correct, rank: s.rank, participants: s.participants, fastestMs: s.fastestMs ?? null,
      }))});
    } catch (e) { res.status(500).json({ error: 'Failed to fetch sessions' }); }
  });
/* ── server.js ── */
if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) throw new Error('Set MONGODB_URI and JWT_SECRET');
const app = express();
app.set('trust proxy', 1);
const dist = path.resolve('dist');
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'same-origin',
    'Strict-Transport-Security': 'max-age=31536000',
  });
  next();
});
app.use(express.json({ limit: '10kb' }));
app.use('/api', auth);
app.use('/api', settings);
app.use('/api', panel);
app.use(express.static(dist));
app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
await connectDB();
app.listen(process.env.PORT || 3000);
