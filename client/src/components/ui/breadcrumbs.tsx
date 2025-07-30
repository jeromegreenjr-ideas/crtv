import { ChevronRight, Home } from 'lucide-react';
import { Link } from 'wouter';

interface BreadcrumbItem {
  label: string;
  href?: string;
  current?: boolean;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  showHome?: boolean;
}

export function Breadcrumbs({ items, showHome = true }: BreadcrumbsProps) {
  return (
    <nav className="flex items-center space-x-1 text-sm text-gray-500" aria-label="Breadcrumb">
      {showHome && (
        <>
          <Link href="/" className="flex items-center hover:text-gray-700 transition-colors">
            <Home className="w-4 h-4" />
            <span className="sr-only">Home</span>
          </Link>
          {items.length > 0 && <ChevronRight className="w-4 h-4" />}
        </>
      )}
      
      {items.map((item, index) => (
        <div key={index} className="flex items-center">
          {item.href && !item.current ? (
            <Link
              href={item.href}
              className="hover:text-gray-700 transition-colors"
            >
              {item.label}
            </Link>
          ) : (
            <span className={item.current ? 'text-gray-900 font-medium' : ''}>
              {item.label}
            </span>
          )}
          
          {index < items.length - 1 && (
            <ChevronRight className="w-4 h-4 mx-1" />
          )}
        </div>
      ))}
    </nav>
  );
}