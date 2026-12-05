import React from 'react';
type P = React.SVGProps<SVGSVGElement>;
const B = {
  xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 24 24', fill: 'none',
  stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
};

export const DashIcon = (p: P) => (<svg {...B} {...p}><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg>);
export const OrdersIcon = (p: P) => (<svg {...B} {...p}><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>);
export const ProductsIcon = (p: P) => (<svg {...B} {...p}><path d="M20.5 7.3 12 12 3.5 7.3"/><path d="M12 22V12"/><path d="M20 16.5V7.5a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 2 7.5v9a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7z"/></svg>);
export const InventoryIcon = (p: P) => (<svg {...B} {...p}><path d="M3 9 12 2l9 7"/><path d="M5 9v12h14V9"/><path d="M9 21v-6h6v6"/></svg>);
export const CategoryIcon = (p: P) => (<svg {...B} {...p}><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>);
export const UsersIcon = (p: P) => (<svg {...B} {...p}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>);
export const SettingsIcon = (p: P) => (<svg {...B} {...p}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.86 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>);
export const ReportsIcon = (p: P) => (<svg {...B} {...p}><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>);
export const ChevronDown = (p: P) => (<svg {...B} {...p}><polyline points="6 9 12 15 18 9"/></svg>);
export const ChevronRight = (p: P) => (<svg {...B} {...p}><polyline points="9 18 15 12 9 6"/></svg>);
export const ChevronLeft = (p: P) => (<svg {...B} {...p}><polyline points="15 18 9 12 15 6"/></svg>);
export const SearchIcon = (p: P) => (<svg {...B} {...p}><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>);
export const CheckIcon = (p: P) => (<svg {...B} {...p}><polyline points="20 6 9 17 4 12"/></svg>);
export const CloseIcon = (p: P) => (<svg {...B} {...p}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>);
export const PlusIcon = (p: P) => (<svg {...B} {...p}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>);
export const MinusIcon = (p: P) => (<svg {...B} {...p}><line x1="5" y1="12" x2="19" y2="12"/></svg>);
export const AlertIcon = (p: P) => (<svg {...B} {...p}><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>);
export const RefreshIcon = (p: P) => (<svg {...B} {...p}><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10"/><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14"/></svg>);
export const WhatsappIcon = (p: P) => (<svg {...B} {...p}><path d="M20.5 3.5A11.9 11.9 0 0 0 3.2 18.2L2 22l3.9-1.2A12 12 0 1 0 20.5 3.5zM12 20.3a8.3 8.3 0 0 1-4.3-1.2l-.3-.2-2.3.7.7-2.3-.2-.3A8.3 8.3 0 1 1 12 20.3zm4.6-6.2c-.3-.1-1.5-.8-1.7-.9s-.4-.1-.6.1-.7.9-.8 1.1-.3.2-.5.1-1.1-.4-2.1-1.3c-.8-.7-1.3-1.5-1.5-1.8s0-.3.1-.5.3-.3.4-.5.2-.3.3-.5 0-.3 0-.5-.6-1.5-.8-2.1-.5-.5-.6-.5h-.5c-.2 0-.5.1-.7.3-.3.3-.9.9-.9 2.2s1 2.6 1.1 2.7 1.9 2.9 4.6 4c.6.3 1.1.4 1.5.5.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2s.2-1.1.1-1.2-.2-.2-.5-.4z" fill="currentColor"/></svg>);
export const PackageIcon = (p: P) => (<svg {...B} {...p}><path d="M16.5 9.4 7.5 4.21"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>);
export const ImagesIcon = (p: P) => (<svg {...B} {...p}><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></svg>);
