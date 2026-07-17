import crypto from "crypto";

const JWT_SECRET = process.env.JWT_SECRET || "spicecraft-super-secret-key-for-jwt-signing-2026";

/**
 * Hash a password using PBKDF2
 */
export function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return { hash, salt };
}

/**
 * Verify a password against a stored PBKDF2 hash
 */
export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const verifyHash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return verifyHash === hash;
}

export interface SessionPayload {
  userId: string;
  name: string;
  email: string;
  role: string;
  exp: number;
}

/**
 * Signs a payload as a simple JWT token using HMAC-SHA256
 */
export function signToken(payload: Omit<SessionPayload, "exp">, expiresInDays = 7): string {
  const header = { alg: "HS256", typ: "JWT" };
  const exp = Math.floor(Date.now() / 1000) + expiresInDays * 24 * 60 * 60;
  
  const fullPayload: SessionPayload = {
    ...payload,
    exp,
  };

  const base64Header = Buffer.from(JSON.stringify(header)).toString("base64url");
  const base64Payload = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  
  const signature = crypto
    .createHmac("sha256", JWT_SECRET)
    .update(`${base64Header}.${base64Payload}`)
    .digest("base64url");

  return `${base64Header}.${base64Payload}.${signature}`;
}

/**
 * Verifies a token and returns the payload if valid
 */
export function verifyToken(token: string): SessionPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [headerSegment, payloadSegment, signatureSegment] = parts;

    // Verify signature
    const calculatedSignature = crypto
      .createHmac("sha256", JWT_SECRET)
      .update(`${headerSegment}.${payloadSegment}`)
      .digest("base64url");

    if (calculatedSignature !== signatureSegment) {
      return null;
    }

    // Decode and verify expiration
    const payloadJson = Buffer.from(payloadSegment, "base64url").toString("utf8");
    const payload = JSON.parse(payloadJson) as SessionPayload;

    if (payload.exp < Math.floor(Date.now() / 1000)) {
      return null; // Expired
    }

    return payload;
  } catch (error) {
    console.error("[Auth] Token verification failed:", error);
    return null;
  }
}
