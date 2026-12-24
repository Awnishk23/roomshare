// Sign in with an email code: for accounts without a password, or a forgotten one.
import { EmailCode } from '../components/emailcode';

export default function EmailCodeSignIn() {
  return <EmailCode mode="sign-in" />;
}
