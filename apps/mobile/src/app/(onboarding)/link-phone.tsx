import { PhoneScreen } from '@homecare/shared/auth';

/** Email / Google accounts must add a verified phone number before anything else. */
export default function LinkPhoneRoute() {
  return <PhoneScreen mode="link" />;
}
