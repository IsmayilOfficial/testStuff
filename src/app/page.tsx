import { IdeaVaultApp } from '@/components/IdeaVaultApp';
import { getVaultSnapshot } from '@/lib/vault-store';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const snapshot = getVaultSnapshot();
  return <IdeaVaultApp initialSnapshot={snapshot} />;
}
