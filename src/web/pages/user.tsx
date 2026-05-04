import { useParams } from 'wouter';
import Dashboard from './dashboard';

export default function UserPage() {
  const params = useParams<{ username: string }>();
  return <Dashboard initialUsername={params.username} />;
}
