import express from 'express';
import path from 'node:path';
import { connectDB } from './db.js';
import { auth } from './auth-routes.js';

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
app.use(express.static(dist));
app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
await connectDB();
app.listen(process.env.PORT || 3000);
