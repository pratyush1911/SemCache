import { createRemoteJWKSet, jwtVerify } from "jose";

const projectId = process.env.FIREBASE_PROJECT_ID || "semcache-web";
const issuer = "https://securetoken.google.com/" + projectId;
const firebaseJwks = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
);

export async function requireFirebaseUser(req, res, next) {
  const authorization = req.get("authorization") || "";
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];

  if (!token) {
    return res.status(401).json({ error: "Authentication required." });
  }

  try {
    const { payload } = await jwtVerify(token, firebaseJwks, {
      algorithms: ["RS256"],
      audience: projectId,
      issuer,
      requiredClaims: ["exp", "iat", "auth_time"],
      maxTokenAge: "1h",
    });

    const now = Math.floor(Date.now() / 1000);
    if (
      typeof payload.sub !== "string" ||
      !payload.sub ||
      typeof payload.auth_time !== "number" ||
      payload.auth_time > now
    ) {
      return res.status(401).json({ error: "Invalid authentication token." });
    }

    req.firebaseUser = {
      uid: payload.sub,
      email: typeof payload.email === "string" ? payload.email : null,
    };

    return next();
  } catch (error) {
    console.warn("Firebase token verification failed:", error.code || error.name);
    return res.status(401).json({ error: "Invalid or expired authentication token." });
  }
}
