// 404: koi aisa URL jo app mein hai hi nahi.

import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import EmptyState from '../ui/EmptyState.jsx';

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <EmptyState
        icon={SearchX}
        title="Page not found"
        description="The page you are looking for does not exist."
        action={
          <Link to="/" className="text-sm font-medium text-brand-600 hover:text-brand-700">
            Go to dashboard
          </Link>
        }
      />
    </div>
  );
}
