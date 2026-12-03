import mongoose from 'mongoose';

const entry = new mongoose.Schema({
  cardId: { type: String, required: true },
  direction: { type: String, required: true, enum: ['left', 'right'] },
}, { _id: false });

const schema = new mongoose.Schema({
  _id: { type: String, required: true },
  queue: { type: [String], required: true },
  history: { type: [entry], required: true },
  revision: { type: Number, required: true, min: 0 },
}, { versionKey: false });

export const Session = mongoose.model('Session', schema);
