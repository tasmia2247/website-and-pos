import React from 'react';

type P = React.SVGProps<SVGSVGElement>;

const base = {
  xmlns: 'http://www.w3.org/2000/svg',
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export const SearchIcon = (p: P) => (
  <svg {...base} {...p}><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
);
export const UserIcon = (p: P) => (
  <svg {...base} {...p}><path d="M20 21a8 8 0 1 0-16 0"/><circle cx="12" cy="7" r="4"/></svg>
);
export const BagIcon = (p: P) => (
  <svg {...base} {...p}><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
);
export const MenuIcon = (p: P) => (
  <svg {...base} {...p}><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
);
export const CloseIcon = (p: P) => (
  <svg {...base} {...p}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
);
export const HeartIcon = (p: P) => (
  <svg {...base} {...p}><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/></svg>
);
export const CheckIcon = (p: P) => (
  <svg {...base} {...p}><polyline points="20 6 9 17 4 12"/></svg>
);
export const ArrowRight = (p: P) => (
  <svg {...base} {...p}><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
);
export const ChevronRight = (p: P) => (
  <svg {...base} {...p}><polyline points="9 18 15 12 9 6"/></svg>
);
export const ChevronLeft = (p: P) => (
  <svg {...base} {...p}><polyline points="15 18 9 12 15 6"/></svg>
);
export const TruckIcon = (p: P) => (
  <svg {...base} {...p}><path d="M14 18V6H2v12h2"/><path d="M14 18h5l3-3v-3h-8"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>
);
export const ShieldIcon = (p: P) => (
  <svg {...base} {...p}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
);
export const LeafIcon = (p: P) => (
  <svg {...base} {...p}><path d="M11 20A7 7 0 0 1 4 13c0-7 7-11 15-11 0 8-4 15-11 15z"/><path d="M4 20c2-4 5-7 11-9"/></svg>
);
export const BoxIcon = (p: P) => (
  <svg {...base} {...p}><path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.3 7 12 12 20.7 7"/><line x1="12" y1="22" x2="12" y2="12"/></svg>
);
export const WhatsappIcon = (p: P) => (
  <svg {...base} {...p} viewBox="0 0 24 24"><path d="M20.5 3.5A11.9 11.9 0 0 0 3.2 18.2L2 22l3.9-1.2A12 12 0 1 0 20.5 3.5zM12 20.3a8.3 8.3 0 0 1-4.3-1.2l-.3-.2-2.3.7.7-2.3-.2-.3A8.3 8.3 0 1 1 12 20.3zm4.6-6.2c-.3-.1-1.5-.8-1.7-.9s-.4-.1-.6.1-.7.9-.8 1.1-.3.2-.5.1-1.1-.4-2.1-1.3c-.8-.7-1.3-1.5-1.5-1.8s0-.3.1-.5.3-.3.4-.5.2-.3.3-.5 0-.3 0-.5-.6-1.5-.8-2.1-.5-.5-.6-.5h-.5c-.2 0-.5.1-.7.3-.3.3-.9.9-.9 2.2s1 2.6 1.1 2.7 1.9 2.9 4.6 4c.6.3 1.1.4 1.5.5.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2s.2-1.1.1-1.2-.2-.2-.5-.4z" fill="currentColor"/></svg>
);
export const FacebookIcon = (p: P) => (
  <svg {...base} {...p} fill="currentColor" stroke="none"><path d="M22 12A10 10 0 1 0 10.4 21.9v-7H7.9V12h2.5V9.8c0-2.4 1.5-3.8 3.7-3.8 1.1 0 2.2.2 2.2.2v2.4h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.3v7A10 10 0 0 0 22 12z"/></svg>
);
export const InstagramIcon = (p: P) => (
  <svg {...base} {...p}><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.4a4 4 0 1 1-7.9 1.1 4 4 0 0 1 7.9-1.1z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
);
export const YoutubeIcon = (p: P) => (
  <svg {...base} {...p}><path d="M22.5 7a2.5 2.5 0 0 0-1.8-1.8C19.2 5 12 5 12 5s-7.2 0-8.7.2A2.5 2.5 0 0 0 1.5 7C1.3 8.6 1.3 12 1.3 12s0 3.4.2 5a2.5 2.5 0 0 0 1.8 1.8c1.5.2 8.7.2 8.7.2s7.2 0 8.7-.2A2.5 2.5 0 0 0 22.5 17c.2-1.6.2-5 .2-5s0-3.4-.2-5z"/><polygon points="9.8 15.3 15.5 12 9.8 8.7" fill="currentColor"/></svg>
);
