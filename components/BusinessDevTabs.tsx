'use client';

import { NavLeaf } from '@/lib/auth';

// The tabs of a page that has sub pages: Internal (Websites, Case Studies, Documentations) and Documents. The side panel
// opens the page; this bar switches between its sub pages. One tab alone is not worth a tab bar, so it is left out.

export default function BusinessDevTabs({ pages, isTabActive, onNavigate }: {
  pages: NavLeaf[];                          // the user's side-panel pages; those with tabs get the bar
  isTabActive: (tab: NavLeaf) => boolean;
  onNavigate: (tab: NavLeaf) => void;
}) {
  const page = pages.find(p => p.tabs?.some(isTabActive));
  const tabs = page?.tabs ?? [];
  if (!page || tabs.length < 2) return null;
  return (
    <div role="tablist" aria-label={page.label} className="flex flex-wrap gap-2 mb-4">
      {tabs.map(tab => {
        const on = isTabActive(tab);
        return (
          <button key={`${tab.id}-${tab.subTab}`} role="tab" aria-selected={on} onClick={() => onNavigate(tab)}
            className="px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-all"
            style={on
              ? { background: 'var(--cn-accent)', color: '#fff', border: '1px solid var(--cn-accent)' }
              : { background: 'var(--cn-bg-input)', color: 'var(--cn-text-primary)', border: '1px solid var(--cn-border)' }}>
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
