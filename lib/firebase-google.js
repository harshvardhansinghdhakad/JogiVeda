import { createRemoteJWKSet, jwtVerify } from 'jose';
import { firebaseProjectId } from './firebase-project.js';

const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));

export async function verifyGoogleIdentity(token, keys = googleKeys) {
  const invalid = () => Object.assign(new Error('Verified Google account se dobara login karein.'), { status: 401 });
  if (typeof token !== 'string' || !token || token.length > 12000) throw invalid();
  let claims;
  try {
    ({ payload: claims } = await jwtVerify(token, keys, {
      algorithms: ['RS256'], audience: firebaseProjectId,
      issuer: 'https://securetoken.google.com/' + firebaseProjectId,
      requiredClaims: ['exp', 'iat', 'sub', 'auth_time'], maxTokenAge: '1h',
    }));
  } catch (error) {
    if (!error.code || ['ERR_JWKS_TIMEOUT','ERR_JOSE_GENERIC'].includes(error.code)) {
      throw Object.assign(new Error('Google login service se sampark nahi hua. Dobara koshish karein.'), { status: 503 });
    }
    throw invalid();
  }
  const now = Math.floor(Date.now() / 1000);
  const providerId = claims.firebase?.identities?.['google.com']?.[0];
  if (claims.firebase?.sign_in_provider !== 'google.com' || claims.firebase?.tenant ||
      claims.email_verified !== true || typeof claims.email !== 'string' || !claims.email ||
      typeof claims.sub !== 'string' || !claims.sub || claims.sub.length > 128 ||
      typeof providerId !== 'string' || !providerId ||
      !Number.isInteger(claims.auth_time) || claims.auth_time > now) throw invalid();
  const email = claims.email.trim().toLowerCase();
  return { providerId, email, name: typeof claims.name === 'string' ? claims.name.trim().slice(0,120) || email : email };
}
