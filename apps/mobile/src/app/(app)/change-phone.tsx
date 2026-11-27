import { PhoneScreen } from '@homecare/shared/auth';

/** Profile → change phone number (confirmed with an SMS code to the new number). */
export default function ChangePhoneRoute() {
  return <PhoneScreen mode="change" />;
}
