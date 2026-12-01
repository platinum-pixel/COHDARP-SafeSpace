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
import type { AppPath, SafetyResourceItem } from '../../types';

interface SafetyResourcesPageProps {
  onNavigate: (path: AppPath) => void;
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
    <div className="space-y-8">
      <div className="pb-5 border-b border-[#E5E9F0]">
        <p className="text-xs font-semibold text-[#174EA6]">Safety &amp; Guidance Library</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#172033] mt-1">
          Safety Resources
        </h1>
        <p className="mt-1.5 text-sm text-[#667085] leading-relaxed max-w-2xl">
          Calm, practical steps for protecting your accounts, preserving digital evidence safely, and
          using built-in platform reporting channels.
        </p>
      </div>

      {/* Emergency Support Banner */}
      <div className="bg-[#FEF8E6] border border-[#F3DF9E] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <LifeBuoy className="w-5 h-5 text-[#0B1F45] mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-display text-sm font-semibold text-[#0B1F45]">
              Immediate Safety Comes First
            </h2>
            <p className="text-xs sm:text-sm text-[#172033] mt-1 leading-relaxed">
              If you or someone you know is in immediate physical danger, please contact your local
              emergency services straight away. COHDARP SafeSpace is a documentation and support
              platform, not an emergency responder.
            </p>
          </div>
        </div>
        <Button variant="navy" size="sm" onClick={() => onNavigate('/contact')}>
          Support Contacts
        </Button>
      </div>

      {/* Search & Category Filter */}
      <div className="bg-[#F5F7FA] rounded-xl border border-[#E5E9F0] p-4 space-y-3.5">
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
            className="form-control w-full h-10 pl-10 pr-4 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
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
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#174EA6] text-white border-[#174EA6]'
                    : 'bg-white text-[#172033] border-[#E5E9F0] hover:border-[#174EA6]/50'
                }`}
              >
                {topic}
              </button>
            );
          })}
        </div>
      </div>

      {/* Guides Grid */}
      {filteredResources.length === 0 ? (
        <div className="bg-[#F5F7FA] rounded-xl border border-[#E5E9F0] p-10 text-center space-y-3">
          <p className="font-display text-base font-semibold text-[#172033]">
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredResources.map((item) => (
            <article
              key={item.id}
              className="interactive-card bg-white rounded-2xl border border-[#E5E9F0] p-6 flex flex-col justify-between space-y-4 shadow-[0_1px_2px_rgba(11,31,69,0.03)]"
            >
              <div className="space-y-3.5">
                <div className="flex items-center gap-2 text-xs text-[#667085]">
                  <span className="font-semibold text-[#174EA6]">{item.topic}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.readTime}</span>
                </div>

                <div>
                  <h2 className="font-display text-lg font-semibold text-[#172033]">{item.title}</h2>
                  <p className="mt-1.5 text-sm text-[#667085] leading-relaxed">{item.summary}</p>
                </div>

                <div className="space-y-2 pt-1">
                  <h3 className="text-xs font-semibold text-[#172033]">Key Guidance</h3>
                  <ul className="space-y-2">
                    {item.keyActions.map((act, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-[#172033]">
                        <CheckCircle2
                          className="w-4 h-4 text-[#16865B] mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="leading-relaxed">{act}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {item.checklist && (
                  <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E5E9F0] space-y-2">
                    <h3 className="text-xs font-semibold text-[#172033]">
                      Interactive Action Checklist
                    </h3>
                    <div className="space-y-2">
                      {item.checklist.map((stepText, idx) => {
                        const key = `${item.id}-${idx}`;
                        const isChecked = Boolean(checkedItems[key]);
                        return (
                          <label
                            key={key}
                            className="flex items-center gap-2.5 text-xs text-[#172033] cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleChecklistItem(key)}
                              className="accent-[#174EA6] w-4 h-4 rounded"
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
                  <div className="p-3.5 rounded-xl bg-[#FEF8E6] border border-[#F3DF9E] text-xs text-[#172033] leading-relaxed">
                    {item.externalNote}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Platform Reporting Directory — Open Hairline-Divided Strip */}
      <section className="bg-white rounded-2xl border border-[#E5E9F0] overflow-hidden">
        <div className="p-6 border-b border-[#E5E9F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#172033]">
              Social Platform Reporting Pathways
            </h2>
            <p className="text-xs sm:text-sm text-[#667085] mt-1">
              In addition to documenting an incident here, consider using the built-in safety tools
              on the platform where content appeared.
            </p>
          </div>
          <Button variant="primary" size="sm" onClick={() => onNavigate('/report')}>
            <span>Document an Incident</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E9F0]">
          {PLATFORM_GUIDES.map((pg) => (
            <div key={pg.name} className="p-5 flex flex-col justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#172033]">{pg.name}</h3>
                <p className="text-xs text-[#667085] mt-1 leading-relaxed">{pg.focus}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#174EA6]">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>In-app safety menu</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
