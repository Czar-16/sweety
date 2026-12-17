import { Droplet } from 'lucide-react';

export function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark"><Droplet size={20} fill="currentColor" aria-hidden="true" /></span>
      <span>Sweety<span className="brand-dot">.</span></span>
    </span>
  );
}
