// Firebase Phone Auth, loaded only when the server is configured for it.
import { initializeApp } from 'firebase/app';
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber, signOut } from 'firebase/auth';

let auth;
let verifier;
let confirmation;

const messages = {
  'auth/invalid-verification-code': 'That code doesn’t match. Try again.',
  'auth/code-expired': 'Request a new code to continue.',
  'auth/too-many-requests': 'Too many codes requested. Try again in an hour.',
  'auth/invalid-phone-number': 'Enter a valid 10-digit Indian mobile number.',
  'auth/quota-exceeded': 'We’ve reached today’s limit for new codes. Please try again tomorrow.'
};
const friendly = error => new Error(messages[error?.code] || 'We couldn’t send the code. Try again in a moment.');

export async function sendFirebaseCode(config, mobile) {
  auth ??= getAuth(initializeApp(config));
  try {
    verifier ??= new RecaptchaVerifier(auth, 'recaptcha', { size: 'invisible' });
    confirmation = await signInWithPhoneNumber(auth, `+91${mobile}`, verifier);
  } catch (error) {
    verifier?.clear();
    verifier = null;
    throw friendly(error);
  }
}

export async function confirmFirebaseCode(code) {
  if (!confirmation) throw new Error('Request a new code to continue.');
  try {
    const { user } = await confirmation.confirm(code);
    const idToken = await user.getIdToken();
    confirmation = null;
    void signOut(auth);
    return idToken;
  } catch (error) {
    throw friendly(error);
  }
}
