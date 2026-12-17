import { Droplet } from 'lucide-react';

export function Brand() {
  return (
    <span className="brand-mark-lockup inline-flex items-center gap-2.5 text-[25px] font-[850] tracking-[-.065em] text-ink">
      <span className="brand-mark grid size-[38px] place-items-center rounded-xl bg-teal text-[#d6f2df]"><Droplet size={20} fill="currentColor" aria-hidden="true" /></span>
      <span>Sweety<span className="brand-dot text-[#388568]">.</span></span>
    </span>
  );
}
