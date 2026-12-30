import express from 'express';
import path from 'node:path';
import { connectDB } from './db.js';
import { auth } from './auth-routes.js';

if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) throw new Error('Set MONGODB_URI and JWT_SECRET');
const app = express();
const dist = path.resolve('dist');
app.use(express.json());
app.use('/api', auth);
app.use(express.static(dist));
app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
await connectDB();
app.listen(process.env.PORT || 3000);
