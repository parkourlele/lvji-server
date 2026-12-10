"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.signToken = signToken;
exports.signAdminToken = signAdminToken;
exports.verifyTokenPayload = verifyTokenPayload;
exports.verifyToken = verifyToken;
exports.verifyAdminToken = verifyAdminToken;
exports.hashPassword = hashPassword;
exports.checkPassword = checkPassword;
const crypto_1 = require("crypto");
const SECRET = process.env.TOKEN_SECRET || 'lvji-miniapp-token-secret';
const EXPIRE = 7 * 24 * 3600;
const ADMIN_EXPIRE = 12 * 3600;
const b64url = (input) => Buffer.from(input).toString('base64url');
function signToken(uid) {
    const payload = { uid, exp: Math.floor(Date.now() / 1000) + EXPIRE, scope: 'user' };
    const body = b64url(JSON.stringify(payload));
    const sign = b64url((0, crypto_1.createHmac)('sha256', SECRET).update(body).digest());
    return `${body}.${sign}`;
}
function signAdminToken(adminId) {
    const payload = {
        uid: adminId,
        exp: Math.floor(Date.now() / 1000) + ADMIN_EXPIRE,
        scope: 'admin',
    };
    const body = b64url(JSON.stringify(payload));
    const sign = b64url((0, crypto_1.createHmac)('sha256', SECRET).update(body).digest());
    return `${body}.${sign}`;
}
function verifyTokenPayload(token) {
    if (!token)
        return null;
    const [body, sign] = token.split('.');
    if (!body || !sign)
        return null;
    const expected = (0, crypto_1.createHmac)('sha256', SECRET).update(body).digest('base64url');
    const a = Buffer.from(sign);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !(0, crypto_1.timingSafeEqual)(a, b))
        return null;
    try {
        const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
        if (payload.exp * 1000 <= Date.now())
            return null;
        return payload;
    }
    catch {
        return null;
    }
}
function verifyToken(token) {
    const payload = verifyTokenPayload(token);
    if (!payload || payload.scope === 'admin')
        return null;
    return payload.uid;
}
function verifyAdminToken(token) {
    const payload = verifyTokenPayload(token);
    if (!payload || payload.scope !== 'admin')
        return null;
    return payload.uid;
}
function hashPassword(plain) {
    const salt = (0, crypto_1.randomBytes)(16).toString('hex');
    const hash = (0, crypto_1.scryptSync)(plain, salt, 64).toString('hex');
    return `${salt}:${hash}`;
}
function checkPassword(plain, stored) {
    const [salt, hash] = (stored || '').split(':');
    if (!salt || !hash)
        return false;
    const calc = (0, crypto_1.scryptSync)(plain, salt, 64);
    const target = Buffer.from(hash, 'hex');
    if (calc.length !== target.length)
        return false;
    return (0, crypto_1.timingSafeEqual)(calc, target);
}
//# sourceMappingURL=token.util.js.map