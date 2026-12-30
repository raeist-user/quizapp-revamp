import mongoose from 'mongoose';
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
