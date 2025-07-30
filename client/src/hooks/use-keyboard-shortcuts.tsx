import { useEffect } from 'react';
import { useLocation } from 'wouter';

interface KeyboardShortcut {
  key: string;
  metaKey?: boolean;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  action: () => void;
  description: string;
}

interface UseKeyboardShortcutsProps {
  shortcuts: KeyboardShortcut[];
  enabled?: boolean;
}

export function useKeyboardShortcuts({ shortcuts, enabled = true }: UseKeyboardShortcutsProps) {
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Don't trigger shortcuts when user is typing in input fields
      const target = event.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.contentEditable === 'true') {
        return;
      }

      for (const shortcut of shortcuts) {
        const keyMatches = event.key.toLowerCase() === shortcut.key.toLowerCase();
        const metaMatches = !!shortcut.metaKey === !!event.metaKey;
        const ctrlMatches = !!shortcut.ctrlKey === !!event.ctrlKey;
        const shiftMatches = !!shortcut.shiftKey === !!event.shiftKey;

        if (keyMatches && metaMatches && ctrlMatches && shiftMatches) {
          event.preventDefault();
          shortcut.action();
          break;
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts, enabled]);

  return { shortcuts };
}

// Common keyboard shortcuts for the application
export function useCommonKeyboardShortcuts() {
  const [, setLocation] = useLocation();

  const commonShortcuts: KeyboardShortcut[] = [
    {
      key: 'p',
      metaKey: true,
      action: () => setLocation('/projects'),
      description: 'Go to Projects'
    },
    {
      key: 'd',
      metaKey: true,
      action: () => setLocation('/dashboard'),
      description: 'Go to Dashboard'
    },
    {
      key: 's',
      metaKey: true,
      action: () => setLocation('/submit-idea'),
      description: 'Submit New Idea'
    },
    {
      key: '/',
      action: () => {
        const searchInput = document.querySelector('[data-search-input]') as HTMLInputElement;
        if (searchInput) {
          searchInput.focus();
        }
      },
      description: 'Focus Search'
    },
    {
      key: 'Escape',
      action: () => {
        // Close any open modals or dropdowns
        const closeButtons = document.querySelectorAll('[data-close-modal]');
        closeButtons.forEach(button => (button as HTMLElement).click());
        
        // Blur focused elements
        const activeElement = document.activeElement as HTMLElement;
        if (activeElement && activeElement.blur) {
          activeElement.blur();
        }
      },
      description: 'Close Modal/Escape'
    }
  ];

  useKeyboardShortcuts({ shortcuts: commonShortcuts });

  return commonShortcuts;
}