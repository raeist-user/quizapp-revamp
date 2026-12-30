import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, PendingReg } from './models.js';
import { ip, count, hit, refund, lock } from './limits.js';
import { requireAuth } from './auth-middleware.js';

export const auth = Router();
const pub = u => ({ id: u._id, name: u.name, username: u.username || '', role: u.role });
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
