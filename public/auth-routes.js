import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, PendingReg } from './models.js';
import { requireAuth } from './auth-middleware.js';

export const auth = Router();
const pub = u => ({ id: u._id, name: u.name, username: u.username || '', role: u.role });
const text = v => (typeof v === 'string' ? v.trim() : '');
const run = fn => (req, res) => fn(req, res).catch(() => res.status(500).json({ error: 'Server error. Try again.' }));

auth.post('/register', run(async (req, res) => {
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
  const id = text(req.body.identifier).toLowerCase();
  const user = id && await User.findOne({ $or: [{ username: id }, { email: id }] });
  if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.password)))
    return res.status(400).json({ error: 'Wrong username or password' });
  if (user.role !== 'host' && user.status === 'pending')
    return res.status(403).json({ error: 'Your account is waiting for teacher approval' });
  res.json({ token: jwt.sign(pub(user), process.env.JWT_SECRET, { expiresIn: '7d' }), user: pub(user) });
}));

auth.get('/me', requireAuth, run(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(401).json({ error: 'Account not found' });
  res.json({ user: pub(user) });
}));
