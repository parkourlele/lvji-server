import { createHmac, timingSafeEqual, randomBytes, scryptSync } from 'crypto';

const SECRET = process.env.TOKEN_SECRET || 'lvji-miniapp-token-secret';
const EXPIRE = 7 * 24 * 3600; // 7 天
const ADMIN_EXPIRE = 12 * 3600; // 后台 12 小时，比用户端更短

export type TokenScope = 'user' | 'admin';

interface TokenPayload {
  uid: number;
  exp: number;
  scope?: TokenScope;
}

const b64url = (input: string | Buffer) => Buffer.from(input).toString('base64url');

/** 生成 token（payload 签名，HMAC-SHA256） */
export function signToken(uid: number): string {
  const payload: TokenPayload = { uid, exp: Math.floor(Date.now() / 1000) + EXPIRE, scope: 'user' };
  const body = b64url(JSON.stringify(payload));
  const sign = b64url(createHmac('sha256', SECRET).update(body).digest());
  return `${body}.${sign}`;
}

/** 生成后台管理员 token，有效期更短 */
export function signAdminToken(adminId: number): string {
  const payload: TokenPayload = {
    uid: adminId,
    exp: Math.floor(Date.now() / 1000) + ADMIN_EXPIRE,
    scope: 'admin',
  };
  const body = b64url(JSON.stringify(payload));
  const sign = b64url(createHmac('sha256', SECRET).update(body).digest());
  return `${body}.${sign}`;
}

/** 校验 token 并返回 payload；非法/过期返回 null */
export function verifyTokenPayload(token?: string): TokenPayload | null {
  if (!token) return null;
  const [body, sign] = token.split('.');
  if (!body || !sign) return null;

  const expected = createHmac('sha256', SECRET).update(body).digest('base64url');
  const a = Buffer.from(sign);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString()) as TokenPayload;
    if (payload.exp * 1000 <= Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

/** 校验用户 token，返回 uid；后台 token 不能用在这里 */
export function verifyToken(token?: string): number | null {
  const payload = verifyTokenPayload(token);
  if (!payload || payload.scope === 'admin') return null;
  return payload.uid;
}

/** 校验后台 token，返回管理员 id */
export function verifyAdminToken(token?: string): number | null {
  const payload = verifyTokenPayload(token);
  if (!payload || payload.scope !== 'admin') return null;
  return payload.uid;
}

/* ==================== 密码哈希（scrypt，Node 内置无额外依赖） ==================== */

export function hashPassword(plain: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(plain, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function checkPassword(plain: string, stored: string): boolean {
  const [salt, hash] = (stored || '').split(':');
  if (!salt || !hash) return false;
  const calc = scryptSync(plain, salt, 64);
  const target = Buffer.from(hash, 'hex');
  if (calc.length !== target.length) return false;
  return timingSafeEqual(calc, target);
}