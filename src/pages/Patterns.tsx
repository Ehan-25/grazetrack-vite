import { lazy, Suspense, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

const Analytics = lazy(() => import('./Analytics'));
const Reports = lazy(() => import('./Reports'));

interface Props {
  onSelectPaddock: (id: string) => void;
}

type Section = 'analytics' | 'reports';

export default function Patterns({ onSelectPaddock }: Props) {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedSection = searchParams.get('section');
  const section: Section = requestedSection === 'reports' ? 'reports' : 'analytics';
  const contentRef = useRef<HTMLDivElement>(null);
  const previousSection = useRef(section);

  useEffect(() => {
    if (requestedSection === section) return;
    const next = new URLSearchParams(searchParams);
    next.set('view', 'patterns');
    next.set('section', section);
    setSearchParams(next, { replace: true });
  }, [requestedSection, searchParams, section, setSearchParams]);

  useEffect(() => {
    if (previousSection.current === section) return;
    previousSection.current = section;

    const content = contentRef.current;
    if (!content) return;
    let observer: MutationObserver | undefined;
    const focusSectionHeading = () => {
      const heading = content.querySelector('h2');
      if (!heading) return false;
      heading.setAttribute('tabindex', '-1');
      heading.focus();
      observer?.disconnect();
      return true;
    };

    if (!focusSectionHeading()) {
      observer = new MutationObserver(focusSectionHeading);
      observer.observe(content, { childList: true, subtree: true });
    }

    return () => observer?.disconnect();
  }, [section]);

  return (
    <div className="patterns-view">
      <header className="patterns-header">
        <div className="analytics-eyebrow">FARM INSIGHTS</div>
        <h1>Patterns</h1>
        <p>Explore grazing analytics and create reports from your farm records.</p>
      </header>

      <nav className="patterns-section-nav" aria-label="Patterns sections">
        <Link
          to="?view=patterns&section=analytics"
          aria-current={section === 'analytics' ? 'page' : undefined}
        >
          Analytics
        </Link>
        <Link
          to="?view=patterns&section=reports"
          aria-current={section === 'reports' ? 'page' : undefined}
        >
          Reports
        </Link>
      </nav>

      <div className="patterns-section-content" ref={contentRef}>
        <Suspense fallback={<div role="status">Loading {section}…</div>}>
          {section === 'analytics'
            ? <Analytics onSelectField={onSelectPaddock} />
            : <Reports />}
        </Suspense>
      </div>
    </div>
  );
}
