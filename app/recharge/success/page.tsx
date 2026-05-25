import { Suspense } from 'react';
import { RechargeSuccessClient } from './RechargeSuccessClient';

export default function RechargeSuccessPage() {
  return (
    <Suspense fallback={null}>
      <RechargeSuccessClient />
    </Suspense>
  );
}
