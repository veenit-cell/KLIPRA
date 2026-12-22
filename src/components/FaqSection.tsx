import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { FAQ_ITEMS } from '../data/klipraData';

interface FaqSectionProps {
  onContact: () => void;
}

export const FaqSection: React.FC<FaqSectionProps> = ({ onContact }) => {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <section
      id="faq"
      data-nav-theme="dark"
      className="mx-auto grid max-w-[1160px] gap-10 px-5 pt-20 pb-24 md:grid-cols-[0.88fr_1.12fr] md:gap-16 md:pt-28"
    >
      {/* Left Sticky Heading */}
      <div className="md:sticky md:top-28 md:self-start">
        <span className="kl-eyebrow">
          <span className="kl-eyebrow-dot" />
          FAQ
        </span>
        <h2 className="font-display mt-5 text-[38px] font-bold leading-[1.06] tracking-[-0.04em] text-white sm:text-[46px]">
          Frequently asked
          <br />
          questions
        </h2>
        <p className="mt-4 max-w-[340px] text-[15.5px] leading-relaxed text-white/58">
          Something else on your mind? A real producer replies within 24 hours.
        </p>
        <button
          type="button"
          onClick={onContact}
          className="kl-cta-blue mt-6 px-6 py-3 text-[14.5px]"
        >
          Write to us
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </button>
      </div>

      {/* Right Accordion List */}
      <div className="divide-y divide-white/[0.09] border-t border-white/[0.09]">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = idx === openIdx;
          return (
            <div key={item.q}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                className="flex w-full items-center justify-between gap-4 py-5 text-left transition hover:text-[#60a5fa] cursor-pointer"
              >
                <span className="text-[16.5px] font-semibold text-white">
                  {item.q}
                </span>
                <ChevronDown
                  className={`h-4.5 w-4.5 shrink-0 text-white/55 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-[#60a5fa]' : ''
                  }`}
                />
              </button>
              <div className="kl-accordion-body" data-open={isOpen}>
                <div className="kl-accordion-inner">
                  <p className="pb-5 pr-8 text-[15px] leading-relaxed text-white/62">
                    {item.a}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
