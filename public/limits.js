import mongoose from 'mongoose';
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
