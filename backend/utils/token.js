import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const COOKIE_NAME = 'gh_token';

const baseCookie = () => ({
  httpOnly: true,
  secure: env.isProd,                       // HTTPS only in production
  sameSite: env.isProd ? 'none' : 'lax',    // 'none' needed when frontend/backend are on different domains
  path: '/',
});

export const sendToken = (res, user, remember = false) => {
  const token = jwt.sign({ id: user._id }, env.jwtSecret, { expiresIn: remember ? env.jwtExpiresIn : '1d' });
  const opts = baseCookie();
  if (remember) opts.maxAge = env.cookieExpiresDays * 24 * 60 * 60 * 1000; // persistent only when "remember me"
  res.cookie(COOKIE_NAME, token, opts);
};

export const clearToken = (res) => res.clearCookie(COOKIE_NAME, baseCookie());
export const verifyToken = (t) => jwt.verify(t, env.jwtSecret);
