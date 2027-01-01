import type {SVGProps} from 'react';
type IconProps = SVGProps<SVGSVGElement> & {size?: number|string;strokeWidth?:number|string};
function Icon({size=24,strokeWidth=1.7,children,...props}:IconProps){return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>{children}</svg>}
export function CaseFileIcon(p:IconProps){return <Icon {...p}><path d="M3 4h7l2 3h9v13H3zM3 7h9M6.5 10.5h3.5m-3.5 3h2"/><circle cx="14.8" cy="13.9" r="3.2"/><path d="m17.1 16.2 2.5 2.5"/></Icon>}
export function ArchiveIcon(p:IconProps){return <Icon {...p}><path d="M3 3h18v5H3zM4 8v13h16V8M7 12h10v5H7zM10 14.5h4M9 5.5h6"/><path d="M8 21v1m8-1v1"/></Icon>}
export function DetectiveBadgeIcon(p:IconProps){return <Icon {...p}><path d="m12 2 3 2.2 4-.1.9 4 2.1 3-2.1 3-.9 4-4-.1L12 22l-3-2.2-4 .1-.9-4L2 13l2.1-3L5 6l4 .1z"/><circle cx="12" cy="10" r="2.5"/><path d="M7.5 17v-1.2c0-2 2-3 4.5-3s4.5 1 4.5 3V17"/></Icon>}
export function FieldManualIcon(p:IconProps){return <Icon {...p}><path d="M4 3h13l3 3v15H4zM16 3v4h4M8 7H6M8 18H6M9 11h7m-7 3h7m-7 3h5"/><path d="m8 7 1.1 1.1 2-2"/></Icon>}
export function BureauSettingsIcon(p:IconProps){return <Icon {...p}><path d="M4 4v16M12 4v16M20 4v16M2 8h4M9 15h6M17 10h6"/><circle cx="4" cy="8" r="2.1" fill="var(--icon-knob-fill, #18252b)"/><circle cx="12" cy="15" r="2.1" fill="var(--icon-knob-fill, #18252b)"/><circle cx="20" cy="10" r="2.1" fill="var(--icon-knob-fill, #18252b)"/></Icon>}
