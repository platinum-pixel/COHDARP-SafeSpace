import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  LifeBuoy,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { SAFETY_RESOURCES } from '../../lib/mockData';
import type { AppRoute, SafetyResourceItem } from '../../types';

interface SafetyResourcesPageProps {
  onNavigate: (route: AppRoute) => void;
}

const TOPICS: Array<'All' | SafetyResourceItem['topic']> = [
  'All',
  'Cyberbullying awareness',
  'Online harassment guidance',
  'Evidence preservation tips',
  'Social media reporting guidance',
  'Online privacy recommendations',
  'Emergency and support resources',
];

const PLATFORM_GUIDES = [
  { name: 'Instagram Safety Centre', focus: 'Impersonation, harassment & private imagery' },
  { name: 'TikTok Safety & Reporting', focus: 'Bullying comment filters & account reports' },
  { name: 'X (Twitter) Help Centre', focus: 'Abusive behaviour & private information removal' },
  { name: 'Discord Trust & Safety', focus: 'Message link reporting & server safety tools' },
];

export function SafetyResourcesPage({ onNavigate }: SafetyResourcesPageProps) {
  const [selectedTopic, setSelectedTopic] = useState<'All' | SafetyResourceItem['topic']>('All');
  const [query, setQuery] = useState('');
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  const filteredResources = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SAFETY_RESOURCES.filter((item) => {
      const topicMatch = selectedTopic === 'All' || item.topic === selectedTopic;
      const queryMatch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q);
      return topicMatch && queryMatch;
    });
  }, [selectedTopic, query]);

  const toggleChecklistItem = (key: string) => {
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="bg-[#F7F8FA] min-h-[calc(100vh-4rem)] py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="max-w-3xl">
          <p className="text-xs font-semibold text-[#158A7E]">Safety & Guidance Library</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1A2A4A] mt-1">
            Online Safety Resources
          </h1>
          <p className="mt-3 text-base text-[#667085] leading-relaxed">
            Calm, practical steps for protecting your accounts, preserving digital evidence safely,
            and navigating platform reporting channels.
          </p>
        </div>

        {/* Emergency Support Notice */}
        <div className="bg-[#FFF4E8] border border-[#FF9F45]/60 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <LifeBuoy className="w-5 h-5 text-[#C4660E] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-bold text-[#1A2A4A]">
                Immediate Safety Comes First
              </h2>
              <p className="text-sm text-[#1A2A4A]/85 mt-1 leading-relaxed">
                If you or someone you know is in immediate physical danger, please contact your
                local emergency services right away. COHDARP SafeSpace is a documentation and
                support platform, not an emergency responder.
              </p>
            </div>
          </div>
          <Button variant="navy" size="sm" onClick={() => onNavigate('contact')}>
            <span>Support Contacts</span>
          </Button>
        </div>

        {/* Search & Filter Controls */}
        <div className="bg-white rounded-xl border border-[#D9DEE5] p-5 space-y-4">
          <div className="relative max-w-md">
            <Search
              className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <label htmlFor="resource-search" className="sr-only">
              Search safety resources
            </label>
            <input
              id="resource-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search guides, checklists, or topics…"
              className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#D9DEE5] bg-[#F7F8FA] text-sm text-[#1A2A4A] focus:bg-white focus:border-[#2EC4B6] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {TOPICS.map((topic) => {
              const active = selectedTopic === topic;
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setSelectedTopic(topic)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#1A2A4A] text-white border-[#1A2A4A]'
                      : 'bg-[#F7F8FA] text-[#1A2A4A] border-[#D9DEE5] hover:border-[#2EC4B6]'
                  }`}
                >
                  {topic}
                </button>
              );
            })}
          </div>
        </div>

        {/* Resource Cards */}
        {filteredResources.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#D9DEE5] p-10 text-center space-y-3">
            <p className="font-display text-lg font-bold text-[#1A2A4A]">
              No matching resources found
            </p>
            <p className="text-sm text-[#667085]">
              Try clearing your search filter or selecting another safety topic.
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setQuery('');
                setSelectedTopic('All');
              }}
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredResources.map((item) => (
              <article
                key={item.id}
                className="bg-white rounded-2xl border border-[#D9DEE5] p-6 sm:p-7 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs text-[#667085]">
                    <span className="font-semibold text-[#158A7E]">{item.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.readTime}</span>
                  </div>

                  <div>
                    <h2 className="font-display text-xl font-bold text-[#1A2A4A]">{item.title}</h2>
                    <p className="mt-2 text-sm text-[#667085] leading-relaxed">{item.summary}</p>
                  </div>

                  <div className="space-y-2 pt-1">
                    <h3 className="text-xs font-bold text-[#1A2A4A]">Key Guidance</h3>
                    <ul className="space-y-2">
                      {item.keyActions.map((act, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-sm text-[#1A2A4A]">
                          <CheckCircle2
                            className="w-4 h-4 text-[#158A7E] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="leading-relaxed">{act}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {item.checklist && (
                    <div className="p-4 rounded-xl bg-[#F7F8FA] border border-[#D9DEE5] space-y-2.5">
                      <h3 className="text-xs font-bold text-[#1A2A4A]">Interactive Action Checklist</h3>
                      <div className="space-y-2">
                        {item.checklist.map((stepText, idx) => {
                          const key = `${item.id}-${idx}`;
                          const isChecked = Boolean(checkedItems[key]);
                          return (
                            <label
                              key={key}
                              className="flex items-center gap-2.5 text-xs text-[#1A2A4A] cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleChecklistItem(key)}
                                className="accent-[#1A2A4A] w-4 h-4 rounded"
                              />
                              <span className={isChecked ? 'line-through text-[#667085]' : ''}>
                                {stepText}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {item.externalNote && (
                    <div className="p-4 rounded-xl bg-[#FFF4E8] border border-[#FF9F45]/50 text-xs text-[#1A2A4A] leading-relaxed">
                      {item.externalNote}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Social Media Reporting Directory */}
        <section className="bg-white rounded-2xl border border-[#D9DEE5] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#1A2A4A]">
                Social Platform Reporting Pathways
              </h2>
              <p className="text-sm text-[#667085] mt-1">
                In addition to documenting an incident here, consider using the built-in reporting
                tools on the platform where the content appeared.
              </p>
            </div>
            <Button variant="primary" size="sm" onClick={() => onNavigate('report')}>
              <span>Document an Incident</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PLATFORM_GUIDES.map((pg) => (
              <div
                key={pg.name}
                className="p-4 rounded-xl bg-[#F7F8FA] border border-[#D9DEE5] flex flex-col justify-between gap-3"
              >
                <div>
                  <h3 className="font-display text-sm font-bold text-[#1A2A4A]">{pg.name}</h3>
                  <p className="text-xs text-[#667085] mt-1 leading-relaxed">{pg.focus}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#158A7E]">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Use in-app safety menu</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
