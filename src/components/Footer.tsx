import React, { useState } from 'react';
import { ExternalLink, Github, Mail } from 'lucide-react';
import { ReportIssueModal } from './modals/ReportIssueModal';

export const Footer: React.FC = () => {
  const [reportOpen, setReportOpen] = useState(false);

  return (
    <>
      <footer className="mt-10">
        <div className="liquid-glass rounded-[24px] px-5 py-4 space-y-3 text-xs text-slate-300/85">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>Built by</span>
              <a
                href="https://ldp-portfolio.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-white hover:text-cyan-200 underline decoration-white/25 underline-offset-4 inline-flex items-center gap-1 transition-colors"
              >
                LDP
                <ExternalLink className="h-3 w-3 opacity-80" />
              </a>
              <span className="text-white/20 hidden sm:inline">•</span>
              <span className="text-slate-300/80">
                Kindly report any issue:{' '}
                <a
                  href="mailto:kolnati08@gmail.com"
                  className="text-cyan-200 hover:text-white underline decoration-cyan-300/30 underline-offset-4 transition-colors"
                >
                  kolnati08@gmail.com
                </a>
              </span>
            </div>

            <p className="text-[11px] text-slate-400">
              © 2026 Skill Share — Learn by Teaching
            </p>
          </div>

          <div className="pt-2.5 border-t border-white/10 flex flex-wrap items-center gap-2">
            <a
              href="https://ldp-portfolio.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="liquid-glass-pill px-3 py-1.5 min-h-[36px] text-[11px] font-medium text-slate-200 hover:text-white inline-flex items-center gap-1.5"
            >
              <ExternalLink className="h-3 w-3 text-cyan-300" />
              Portfolio
            </a>

            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="liquid-glass-pill px-3 py-1.5 min-h-[36px] text-[11px] font-medium text-slate-200 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Mail className="h-3 w-3 text-cyan-300" />
              Report an Issue / Feedback
            </button>

            <a
              href="https://github.com/LDP-Boss/SkillShare"
              target="_blank"
              rel="noopener noreferrer"
              className="liquid-glass-pill px-3 py-1.5 min-h-[36px] text-[11px] font-medium text-slate-200 hover:text-white inline-flex items-center gap-1.5"
            >
              <Github className="h-3 w-3 text-cyan-300" />
              GitHub
            </a>
          </div>
        </div>
      </footer>

      <ReportIssueModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
      />
    </>
  );
};
