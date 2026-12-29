import Message from '../models/Message.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const sendContact = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;
  await Message.create({ type: 'contact', name, email, subject, message });
  res.status(201).json({ success: true, message: 'Thanks! Your message has been received. We will reply by email or phone.' });
});
export const subscribe = asyncHandler(async (req, res) => {
  const email = req.body.email.toLowerCase();
  if (!(await Message.exists({ type: 'newsletter', email }))) await Message.create({ type: 'newsletter', email });
  res.status(201).json({ success: true, message: 'You are subscribed to GadgetHub updates.' });
});
