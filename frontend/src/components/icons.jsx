function Svg({ children, className = 'h-4 w-4', strokeWidth = 1.75, ...rest }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export function LayoutDashboard(props) {
  return (
    <Svg {...props}>
      <rect x="3" y="3" width="7.5" height="9.5" rx="1.5" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <rect x="3" y="3" width="7.5" height="9.5" rx="1.5" />
      <rect x="13.5" y="3" width="7.5" height="5.5" rx="1.5" />
      <rect x="13.5" y="11.5" width="7.5" height="9.5" rx="1.5" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <rect x="13.5" y="11.5" width="7.5" height="9.5" rx="1.5" />
      <rect x="3" y="15.5" width="7.5" height="5.5" rx="1.5" />
    </Svg>
  );
}

export function Search(props) {
  return (
    <Svg {...props}>
      <circle cx="11" cy="11" r="6.8" fill="currentColor" fillOpacity="0.1" stroke="none" />
      <circle cx="11" cy="11" r="6.8" />
      <path d="M16 16L20.5 20.5" />
    </Svg>
  );
}

export function SearchX(props) {
  return (
    <Svg {...props}>
      <circle cx="11" cy="11" r="6.8" fill="currentColor" fillOpacity="0.1" stroke="none" />
      <circle cx="11" cy="11" r="6.8" />
      <path d="M16 16L20.5 20.5" />
      <path d="M8.8 8.8L13.2 13.2M13.2 8.8L8.8 13.2" />
    </Svg>
  );
}

export function BookMarked(props) {
  return (
    <Svg {...props}>
      <path d="M5 4.5C5 3.67 5.67 3 6.5 3H19V18H6.5C5.67 18 5 18.67 5 19.5V4.5Z" fill="currentColor" fillOpacity="0.12" stroke="none" />
      <path d="M5 4.5C5 3.67 5.67 3 6.5 3H19V18H6.5C5.67 18 5 18.67 5 19.5V4.5Z" />
      <path d="M5 19.5C5 20.33 5.67 21 6.5 21H19" />
      <path d="M11 3V10L13 8.6L15 10V3" fill="currentColor" fillOpacity="0.26" />
    </Svg>
  );
}

export function BookmarkCheck(props) {
  return (
    <Svg {...props}>
      <path d="M6 3.5H18V20.5L12 16.8L6 20.5V3.5Z" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <path d="M6 3.5H18V20.5L12 16.8L6 20.5V3.5Z" />
      <path d="M9.3 10L11.1 11.8L14.9 8" />
    </Svg>
  );
}

export function BookOpen(props) {
  return (
    <Svg {...props}>
      <path d="M12 6.8C13.5 5.5 15.5 4.8 17.8 4.8H21V18.5H17.8C15.5 18.5 13.5 19.1 12 20.4V6.8Z" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <path d="M12 6.8C10.5 5.5 8.5 4.8 6.2 4.8H3V18.5H6.2C8.5 18.5 10.5 19.1 12 20.4" />
      <path d="M12 6.8C13.5 5.5 15.5 4.8 17.8 4.8H21V18.5H17.8C15.5 18.5 13.5 19.1 12 20.4V6.8Z" />
    </Svg>
  );
}

export function BookOpenCheck(props) {
  return (
    <Svg {...props}>
      <path d="M12 7C13.4 5.6 15.4 5 17.8 5H21V18.5H17.8C15.4 18.5 13.4 19.1 12 20.4V7Z" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <path d="M12 7C10.6 5.6 8.6 5 6.2 5H3V18.5H6.2C8.6 18.5 10.6 19.1 12 20.4V7Z" />
      <path d="M12 7C13.4 5.6 15.4 5 17.8 5H21V18.5H17.8C15.4 18.5 13.4 19.1 12 20.4" />
      <path d="M14.4 11.4L16 13L19 9.8" />
    </Svg>
  );
}

export function BookCopy(props) {
  return (
    <Svg {...props}>
      <rect x="8" y="3" width="12.5" height="14" rx="1.6" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <path d="M8 5C8 3.9 8.9 3 10 3H20V16.5H10C8.9 16.5 8 17.4 8 18.5" />
      <path d="M8 5V18.5C8 19.3 8.7 20 9.5 20H20" />
      <path d="M4.5 7.5V19C4.5 20.1 5.4 21 6.5 21H15.5" />
    </Svg>
  );
}

export function BookPlus(props) {
  return (
    <Svg {...props}>
      <path d="M5 4.5C5 3.67 5.67 3 6.5 3H19V18H6.5C5.67 18 5 18.67 5 19.5V4.5Z" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <path d="M5 4.5C5 3.67 5.67 3 6.5 3H19V18H6.5C5.67 18 5 18.67 5 19.5V4.5Z" />
      <path d="M5 19.5C5 20.33 5.67 21 6.5 21H19" />
      <path d="M12 7.5V13.5M9 10.5H15" />
    </Svg>
  );
}

export function BookUp(props) {
  return (
    <Svg {...props}>
      <path d="M5 4.5C5 3.67 5.67 3 6.5 3H19V18H6.5C5.67 18 5 18.67 5 19.5V4.5Z" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <path d="M5 4.5C5 3.67 5.67 3 6.5 3H19V18H6.5C5.67 18 5 18.67 5 19.5V4.5Z" />
      <path d="M5 19.5C5 20.33 5.67 21 6.5 21H19" />
      <path d="M12 13.5V7.5M9.5 10L12 7.5L14.5 10" />
    </Svg>
  );
}

export function BookDown(props) {
  return (
    <Svg {...props}>
      <path d="M5 4.5C5 3.67 5.67 3 6.5 3H19V18H6.5C5.67 18 5 18.67 5 19.5V4.5Z" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <path d="M5 4.5C5 3.67 5.67 3 6.5 3H19V18H6.5C5.67 18 5 18.67 5 19.5V4.5Z" />
      <path d="M5 19.5C5 20.33 5.67 21 6.5 21H19" />
      <path d="M12 7.5V13.5M9.5 11L12 13.5L14.5 11" />
    </Svg>
  );
}

export function ClipboardList(props) {
  return (
    <Svg {...props}>
      <rect x="5" y="4.5" width="14" height="16.5" rx="1.8" fill="currentColor" fillOpacity="0.12" stroke="none" />
      <rect x="9" y="2.5" width="6" height="3.5" rx="1" />
      <path d="M9 4.5H7C5.9 4.5 5 5.4 5 6.5V19C5 20.1 5.9 21 7 21H17C18.1 21 19 20.1 19 19V6.5C19 5.4 18.1 4.5 17 4.5H15" />
      <path d="M9 10.5H15M9 14H15M9 17.5H12.5" />
    </Svg>
  );
}

export function RotateCcw(props) {
  return (
    <Svg {...props}>
      <path d="M4 12A8 8 0 1 0 6.3 6.3L4 8.6" />
      <path d="M4 4V8.6H8.6" />
    </Svg>
  );
}

export function RefreshCw(props) {
  return (
    <Svg {...props}>
      <path d="M20 11A8 8 0 0 0 6.3 6.3L4 8.6" />
      <path d="M4 4V8.6H8.6" />
      <path d="M4 13A8 8 0 0 0 17.7 17.7L20 15.4" />
      <path d="M20 20V15.4H15.4" />
    </Svg>
  );
}

export function Repeat(props) {
  return (
    <Svg {...props}>
      <path d="M17 3L20.5 6.5L17 10" />
      <path d="M3.5 11V9.5C3.5 7.8 4.8 6.5 6.5 6.5H20.5" />
      <path d="M7 21L3.5 17.5L7 14" />
      <path d="M20.5 13V14.5C20.5 16.2 19.2 17.5 17.5 17.5H3.5" />
    </Svg>
  );
}

export function Library(props) {
  return (
    <Svg {...props}>
      <rect x="3.5" y="4" width="3.8" height="16" rx="0.8" fill="currentColor" fillOpacity="0.16" stroke="none" />
      <rect x="3.5" y="4" width="3.8" height="16" rx="0.8" />
      <rect x="9.3" y="6.5" width="3.6" height="13.5" rx="0.8" />
      <path d="M15 5.2L19.4 6.2L17.4 20L13 19Z" fill="currentColor" fillOpacity="0.16" stroke="none" />
      <path d="M15 5.2L19.4 6.2L17.4 20L13 19" />
      <path d="M2.5 20H21.5" />
    </Svg>
  );
}

export function Users(props) {
  return (
    <Svg {...props}>
      <circle cx="9.2" cy="8" r="3.2" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <circle cx="9.2" cy="8" r="3.2" />
      <path d="M3.5 19.5C3.5 16.5 6 14 9.2 14C12.4 14 14.9 16.5 14.9 19.5" />
      <path d="M15.6 5.4C17.2 5.8 18.3 7.2 18.3 8.8C18.3 10.4 17.2 11.7 15.6 12.1" />
      <path d="M17.2 14.3C19.2 14.9 20.5 16.9 20.5 19.5" />
    </Svg>
  );
}

export function User(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="8" r="3.6" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <circle cx="12" cy="8" r="3.6" />
      <path d="M5 19.5C5 16.1 8.1 13.5 12 13.5C15.9 13.5 19 16.1 19 19.5" />
    </Svg>
  );
}

export function UserPlus(props) {
  return (
    <Svg {...props}>
      <circle cx="9.5" cy="8" r="3.4" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <circle cx="9.5" cy="8" r="3.4" />
      <path d="M3.5 19.5C3.5 16.3 6.2 13.8 9.5 13.8C12.8 13.8 15.5 16.3 15.5 19.5" />
      <path d="M18.5 8V14M15.5 11H21.5" />
    </Svg>
  );
}

export function UserSearch(props) {
  return (
    <Svg {...props}>
      <circle cx="9.5" cy="7.5" r="3.2" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <circle cx="9.5" cy="7.5" r="3.2" />
      <path d="M3.5 19C3.5 16 6.1 13.5 9.5 13.5C10.5 13.5 11.4 13.7 12.2 14.1" />
      <circle cx="16.5" cy="15.5" r="3" />
      <path d="M18.7 17.7L21 20" />
    </Svg>
  );
}

export function GraduationCap(props) {
  return (
    <Svg {...props}>
      <path d="M2.5 9.5L12 5L21.5 9.5L12 14L2.5 9.5Z" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <path d="M2.5 9.5L12 5L21.5 9.5L12 14L2.5 9.5Z" />
      <path d="M6.5 11.5V16C6.5 17.5 9 19 12 19C15 19 17.5 17.5 17.5 16V11.5" />
      <path d="M20.5 10V15.5" />
    </Svg>
  );
}

export function Presentation(props) {
  return (
    <Svg {...props}>
      <rect x="3" y="4" width="18" height="12" rx="1.6" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <rect x="3" y="4" width="18" height="12" rx="1.6" />
      <path d="M8 10.5H13M8 7.5H16" />
      <path d="M12 16V19.5M8.5 20.5L12 17.5L15.5 20.5" />
    </Svg>
  );
}

export function ShieldCheck(props) {
  return (
    <Svg {...props}>
      <path d="M12 3L4.5 6V11.8C4.5 16.4 7.7 19.9 12 21.2C16.3 19.9 19.5 16.4 19.5 11.8V6L12 3Z" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <path d="M12 3L4.5 6V11.8C4.5 16.4 7.7 19.9 12 21.2C16.3 19.9 19.5 16.4 19.5 11.8V6L12 3Z" />
      <path d="M8.8 12.2L11 14.4L15.4 9.8" />
    </Svg>
  );
}

export function Settings2(props) {
  return (
    <Svg {...props}>
      <path d="M4 7H14M18 7H20" />
      <circle cx="16" cy="7" r="2" fill="currentColor" fillOpacity="0.18" stroke="none" />
      <circle cx="16" cy="7" r="2" />
      <path d="M4 17H6M10 17H20" />
      <circle cx="8" cy="17" r="2" fill="currentColor" fillOpacity="0.18" stroke="none" />
      <circle cx="8" cy="17" r="2" />
      <path d="M4 12H20" strokeOpacity="0.35" />
    </Svg>
  );
}

export function History(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.2" fill="currentColor" fillOpacity="0.1" stroke="none" />
      <path d="M3.8 12A8.2 8.2 0 1 0 6.2 6.2L3.8 8.6" />
      <path d="M3.8 4.2V8.6H8.2" />
      <path d="M12 7.8V12.2L15 14" />
    </Svg>
  );
}

export function Clock3(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.12" stroke="none" />
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12H16" />
    </Svg>
  );
}

export function AlarmClock(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="13" r="7.5" fill="currentColor" fillOpacity="0.12" stroke="none" />
      <circle cx="12" cy="13" r="7.5" />
      <path d="M12 9V13L14.8 14.6" />
      <path d="M5 4.5L3 6.5M19 4.5L21 6.5" />
      <path d="M7.5 19.2L5.8 21M16.5 19.2L18.2 21" />
    </Svg>
  );
}

export function CalendarDays(props) {
  return (
    <Svg {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="1.8" fill="currentColor" fillOpacity="0.1" stroke="none" />
      <rect x="3.5" y="5" width="17" height="15.5" rx="1.8" />
      <path d="M3.5 9.5H20.5" />
      <path d="M8 3.2V6.5M16 3.2V6.5" />
      <path d="M8 13.5H8.1M12 13.5H12.1M16 13.5H16.1M8 17H8.1M12 17H12.1" strokeWidth="2.1" />
    </Svg>
  );
}

export function ScanLine(props) {
  return (
    <Svg {...props}>
      <path d="M4 8V5.8C4 4.8 4.8 4 5.8 4H8M16 4H18.2C19.2 4 20 4.8 20 5.8V8M20 16V18.2C20 19.2 19.2 20 18.2 20H16M8 20H5.8C4.8 20 4 19.2 4 18.2V16" />
      <path d="M3.5 12H20.5" />
    </Svg>
  );
}

export function MapPin(props) {
  return (
    <Svg {...props}>
      <path d="M12 21C12 21 18.2 15.2 18.2 9.8C18.2 6.2 15.4 3.5 12 3.5C8.6 3.5 5.8 6.2 5.8 9.8C5.8 15.2 12 21 12 21Z" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <path d="M12 21C12 21 18.2 15.2 18.2 9.8C18.2 6.2 15.4 3.5 12 3.5C8.6 3.5 5.8 6.2 5.8 9.8C5.8 15.2 12 21 12 21Z" />
      <circle cx="12" cy="9.8" r="2.3" />
    </Svg>
  );
}

export function Eye(props) {
  return (
    <Svg {...props}>
      <path d="M2.5 12C4.8 7.8 8.2 5.8 12 5.8C15.8 5.8 19.2 7.8 21.5 12C19.2 16.2 15.8 18.2 12 18.2C8.2 18.2 4.8 16.2 2.5 12Z" fill="currentColor" fillOpacity="0.12" stroke="none" />
      <path d="M2.5 12C4.8 7.8 8.2 5.8 12 5.8C15.8 5.8 19.2 7.8 21.5 12C19.2 16.2 15.8 18.2 12 18.2C8.2 18.2 4.8 16.2 2.5 12Z" />
      <circle cx="12" cy="12" r="2.7" />
    </Svg>
  );
}

export function EyeOff(props) {
  return (
    <Svg {...props}>
      <path d="M10.4 6.1A9.8 9.8 0 0 1 12 5.8C15.8 5.8 19.2 7.8 21.5 12A13.8 13.8 0 0 1 18.6 15.6" />
      <path d="M6.3 8.1A13.8 13.8 0 0 0 2.5 12C4.8 16.2 8.2 18.2 12 18.2A9.8 9.8 0 0 0 15.6 17.5" />
      <path d="M10 10A2.8 2.8 0 0 0 14 14" />
      <path d="M3.5 3.5L20.5 20.5" />
    </Svg>
  );
}

export function CheckCircle2(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.4 12.2L10.8 14.6L15.8 9.6" />
    </Svg>
  );
}

export function AlertTriangle(props) {
  return (
    <Svg {...props}>
      <path d="M10.5 4.2L3.2 17.6C2.5 18.9 3.4 20.5 4.9 20.5H19.1C20.6 20.5 21.5 18.9 20.8 17.6L13.5 4.2C12.8 2.9 11.2 2.9 10.5 4.2Z" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <path d="M10.5 4.2L3.2 17.6C2.5 18.9 3.4 20.5 4.9 20.5H19.1C20.6 20.5 21.5 18.9 20.8 17.6L13.5 4.2C12.8 2.9 11.2 2.9 10.5 4.2Z" />
      <path d="M12 9.2V13.4M12 16.7H12.01" strokeWidth="1.95" />
    </Svg>
  );
}

export function AlertOctagon(props) {
  return (
    <Svg {...props}>
      <path d="M8.2 3.2H15.8L20.8 8.2V15.8L15.8 20.8H8.2L3.2 15.8V8.2L8.2 3.2Z" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <path d="M8.2 3.2H15.8L20.8 8.2V15.8L15.8 20.8H8.2L3.2 15.8V8.2L8.2 3.2Z" />
      <path d="M12 8.2V12.8M12 16H12.01" strokeWidth="1.95" />
    </Svg>
  );
}

export function HelpCircle(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.12" stroke="none" />
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.6 9.4C9.9 8.1 10.9 7.3 12.1 7.3C13.6 7.3 14.7 8.3 14.7 9.6C14.7 11 13.4 11.6 12.5 12.2C12 12.5 11.9 13 11.9 13.6" />
      <path d="M12 16.8H12.01" strokeWidth="2" />
    </Svg>
  );
}

export function XCircle(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.12" stroke="none" />
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.2 9.2L14.8 14.8M14.8 9.2L9.2 14.8" />
    </Svg>
  );
}

export function X(props) {
  return (
    <Svg {...props}>
      <path d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5" />
    </Svg>
  );
}

export function Plus(props) {
  return (
    <Svg {...props}>
      <path d="M12 5V19M5 12H19" />
    </Svg>
  );
}

export function Pencil(props) {
  return (
    <Svg {...props}>
      <path d="M4.5 19.5L8.2 18.6L18.8 8C19.6 7.2 19.6 5.9 18.8 5.2C18 4.4 16.8 4.4 16 5.2L5.4 15.8L4.5 19.5Z" fill="currentColor" fillOpacity="0.12" stroke="none" />
      <path d="M4.5 19.5L8.2 18.6L18.8 8C19.6 7.2 19.6 5.9 18.8 5.2C18 4.4 16.8 4.4 16 5.2L5.4 15.8L4.5 19.5Z" />
      <path d="M14.2 7L17 9.8" />
    </Svg>
  );
}

export function ChevronDown(props) {
  return (
    <Svg {...props}>
      <path d="M6.5 9.5L12 15L17.5 9.5" />
    </Svg>
  );
}

export function ArrowLeft(props) {
  return (
    <Svg {...props}>
      <path d="M19 12H5.5M11 6.5L5.5 12L11 17.5" />
    </Svg>
  );
}

export function ArrowRight(props) {
  return (
    <Svg {...props}>
      <path d="M5 12H18.5M13 6.5L18.5 12L13 17.5" />
    </Svg>
  );
}

export function Menu(props) {
  return (
    <Svg {...props}>
      <path d="M4 7H20M4 12H20M4 17H20" />
    </Svg>
  );
}

export function Lock(props) {
  return (
    <Svg {...props}>
      <rect x="5" y="10.5" width="14" height="10" rx="1.8" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <rect x="5" y="10.5" width="14" height="10" rx="1.8" />
      <path d="M8.5 10.5V7.8C8.5 5.6 10.1 4 12 4C13.9 4 15.5 5.6 15.5 7.8V10.5" />
      <circle cx="12" cy="15.5" r="1.2" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function Unlock(props) {
  return (
    <Svg {...props}>
      <rect x="5" y="10.5" width="14" height="10" rx="1.8" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <rect x="5" y="10.5" width="14" height="10" rx="1.8" />
      <path d="M8.5 10.5V7.8C8.5 5.6 10.1 4 12 4C13.5 4 14.8 4.9 15.3 6.2" />
      <circle cx="12" cy="15.5" r="1.2" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function KeyRound(props) {
  return (
    <Svg {...props}>
      <circle cx="8.2" cy="15.2" r="4.2" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <circle cx="8.2" cy="15.2" r="4.2" />
      <path d="M11.3 12.1L19.5 4M16.5 7L19 9.5M14 9.5L16 11.5" />
    </Svg>
  );
}

export function LogIn(props) {
  return (
    <Svg {...props}>
      <path d="M14 4H18.5C19.6 4 20.5 4.9 20.5 6V18C20.5 19.1 19.6 20 18.5 20H14" />
      <path d="M3.5 12H14.5M10.5 8L14.5 12L10.5 16" />
    </Svg>
  );
}

export function LogOut(props) {
  return (
    <Svg {...props}>
      <path d="M10 4H5.5C4.4 4 3.5 4.9 3.5 6V18C3.5 19.1 4.4 20 5.5 20H10" />
      <path d="M9.5 12H20.5M16.5 8L20.5 12L16.5 16" />
    </Svg>
  );
}

export function LayoutGrid(props) {
  return (
    <Svg {...props}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.2" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.2" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.2" />
    </Svg>
  );
}

export function List(props) {
  return (
    <Svg {...props}>
      <path d="M9 6.5H20M9 12H20M9 17.5H20" />
      <circle cx="5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="5" cy="12" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="5" cy="17.5" r="1.1" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function MousePointerClick(props) {
  return (
    <Svg {...props}>
      <path d="M9.5 9.5L13 20.5L15.2 15.2L20.5 13L9.5 9.5Z" fill="currentColor" fillOpacity="0.16" stroke="none" />
      <path d="M9.5 9.5L13 20.5L15.2 15.2L20.5 13L9.5 9.5Z" />
      <path d="M8.5 4.2V6M4.2 8.5H6M5.5 5.5L6.8 6.8M11.6 5.5L10.3 6.8" />
    </Svg>
  );
}

export function Footprints(props) {
  return (
    <Svg {...props}>
      <ellipse cx="7.8" cy="8.2" rx="2.4" ry="3.8" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <ellipse cx="7.8" cy="8.2" rx="2.4" ry="3.8" />
      <circle cx="7.8" cy="14.6" r="1.6" />
      <ellipse cx="16.2" cy="12.2" rx="2.4" ry="3.8" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <ellipse cx="16.2" cy="12.2" rx="2.4" ry="3.8" />
      <circle cx="16.2" cy="18.6" r="1.6" />
    </Svg>
  );
}

export function PackageOpen(props) {
  return (
    <Svg {...props}>
      <path d="M4.5 9.5L12 13L19.5 9.5V17.2L12 20.8L4.5 17.2V9.5Z" fill="currentColor" fillOpacity="0.12" stroke="none" />
      <path d="M4.5 9.5L12 13L19.5 9.5V17.2L12 20.8L4.5 17.2V9.5Z" />
      <path d="M12 13V20.8" />
      <path d="M4.5 9.5L2.5 6.8L9.8 3.6L12 6.3L14.2 3.6L21.5 6.8L19.5 9.5" />
    </Svg>
  );
}

export function Inbox(props) {
  return (
    <Svg {...props}>
      <path d="M3.5 13H8.5L10 15.5H14L15.5 13H20.5V18C20.5 19.1 19.6 20 18.5 20H5.5C4.4 20 3.5 19.1 3.5 18V13Z" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <path d="M3.5 13L6.2 5.2C6.5 4.4 7.3 4 8.1 4H15.9C16.7 4 17.5 4.4 17.8 5.2L20.5 13V18C20.5 19.1 19.6 20 18.5 20H5.5C4.4 20 3.5 19.1 3.5 18V13Z" />
      <path d="M3.5 13H8.5L10 15.5H14L15.5 13H20.5" />
    </Svg>
  );
}

export function Archive(props) {
  return (
    <Svg {...props}>
      <rect x="4.5" y="8.5" width="15" height="11.5" rx="1.6" fill="currentColor" fillOpacity="0.12" stroke="none" />
      <rect x="3" y="4" width="18" height="4.5" rx="1.2" />
      <path d="M4.5 8.5V18.4C4.5 19.3 5.2 20 6.1 20H17.9C18.8 20 19.5 19.3 19.5 18.4V8.5" />
      <path d="M9.5 12.8H14.5" />
    </Svg>
  );
}

export function Activity(props) {
  return (
    <Svg {...props}>
      <path d="M3 12.5H7L9.5 6.5L14.2 17.5L17 12.5H21" />
    </Svg>
  );
}

export function Save(props) {
  return (
    <Svg {...props}>
      <path d="M5.5 4H16.5L20 7.5V18.5C20 19.6 19.1 20.5 18 20.5H6C4.9 20.5 4 19.6 4 18.5V5.5C4 4.7 4.7 4 5.5 4Z" fill="currentColor" fillOpacity="0.12" stroke="none" />
      <path d="M5.5 4H16.5L20 7.5V18.5C20 19.6 19.1 20.5 18 20.5H6C4.9 20.5 4 19.6 4 18.5V5.5C4 4.7 4.7 4 5.5 4Z" />
      <path d="M8 4V9H15V4" />
      <rect x="7.5" y="13" width="9" height="7.5" rx="1" />
    </Svg>
  );
}

export function Layers(props) {
  return (
    <Svg {...props}>
      <path d="M12 4L3.5 8.5L12 13L20.5 8.5L12 4Z" fill="currentColor" fillOpacity="0.16" stroke="none" />
      <path d="M12 4L3.5 8.5L12 13L20.5 8.5L12 4Z" />
      <path d="M3.5 12.5L12 17L20.5 12.5" />
      <path d="M3.5 16.5L12 21L20.5 16.5" />
    </Svg>
  );
}

export function Scale(props) {
  return (
    <Svg {...props}>
      <path d="M12 4V20M7.5 20H16.5M5 7.5H19" />
      <path d="M6.5 7.5L4 13.5C4.8 14.5 5.6 14.8 6.5 14.8C7.4 14.8 8.2 14.5 9 13.5L6.5 7.5Z" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <path d="M6.5 7.5L4 13.5C4.8 14.5 5.6 14.8 6.5 14.8C7.4 14.8 8.2 14.5 9 13.5L6.5 7.5Z" />
      <path d="M17.5 7.5L15 13.5C15.8 14.5 16.6 14.8 17.5 14.8C18.4 14.8 19.2 14.5 20 13.5L17.5 7.5Z" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <path d="M17.5 7.5L15 13.5C15.8 14.5 16.6 14.8 17.5 14.8C18.4 14.8 19.2 14.5 20 13.5L17.5 7.5Z" />
    </Svg>
  );
}

export function ScrollText(props) {
  return (
    <Svg {...props}>
      <path d="M7.5 4H18C19.1 4 20 4.9 20 6V16.5C20 18.4 18.4 20 16.5 20H6.5C4.9 20 3.5 18.7 3.5 17V16.5H14.5V17.5C14.5 18.9 15.6 20 17 20" fill="currentColor" fillOpacity="0.12" stroke="none" />
      <path d="M7 6V16.5H15V17.5C15 18.9 16.1 20 17.5 20C18.9 20 20 18.9 20 17.5V6C20 4.9 19.1 4 18 4H9C7.9 4 7 4.9 7 6Z" />
      <path d="M7 16.5H3.5V17.5C3.5 18.9 4.6 20 6 20H17.5" />
      <path d="M10.5 8.5H16.5M10.5 12H16.5" />
    </Svg>
  );
}

const EMBLEMS = {
  books: (
    <>
      <rect x="3.5" y="4" width="4" height="16" rx="0.9" fill="currentColor" fillOpacity="0.18" stroke="none" />
      <path d="M14.2 5.2L19 4L21.5 18.5L16.7 19.7Z" fill="currentColor" fillOpacity="0.18" stroke="none" />
      <rect x="3.5" y="4" width="4" height="16" rx="0.9" />
      <rect x="9.2" y="6" width="3.8" height="14" rx="0.9" />
      <path d="M14.4 5.5L18.8 4.4L21.4 18.4L17 19.5Z" />
      <path d="M2.5 20H21.5" />
    </>
  ),
  'book-open-text': (
    <>
      <path d="M12 6.8C13.6 5.4 15.6 4.8 18 4.8H21V18.8H18C15.6 18.8 13.6 19.4 12 20.6V6.8Z" fill="currentColor" fillOpacity="0.18" stroke="none" />
      <path d="M12 6.8C10.4 5.4 8.4 4.8 6 4.8H3V18.8H6C8.4 18.8 10.4 19.4 12 20.6V6.8Z" />
      <path d="M12 6.8C13.6 5.4 15.6 4.8 18 4.8H21V18.8H18C15.6 18.8 13.6 19.4 12 20.6" />
      <path d="M6 9.8H9.2M6 13H9.2M14.8 9.8H18M14.8 13H18" strokeOpacity="0.7" />
    </>
  ),
  barcode: (
    <>
      <rect x="4.5" y="6.5" width="15" height="11" rx="1" fill="currentColor" fillOpacity="0.12" stroke="none" />
      <path d="M3.5 8V5.5C3.5 4.4 4.4 3.5 5.5 3.5H8M16 3.5H18.5C19.6 3.5 20.5 4.4 20.5 5.5V8M20.5 16V18.5C20.5 19.6 19.6 20.5 18.5 20.5H16M8 20.5H5.5C4.4 20.5 3.5 19.6 3.5 18.5V16" />
      <path d="M7.5 7.5V16.5M10.5 7.5V16.5M13.5 7.5V16.5M16.5 7.5V16.5" />
    </>
  ),
  'identification-card': (
    <>
      <rect x="2.5" y="5" width="19" height="14" rx="2" fill="currentColor" fillOpacity="0.12" stroke="none" />
      <rect x="2.5" y="5" width="19" height="14" rx="2" />
      <circle cx="8.5" cy="10.8" r="2.2" />
      <path d="M5.6 15.8C6 14.3 7.1 13.5 8.5 13.5C9.9 13.5 11 14.3 11.4 15.8" />
      <path d="M13.8 10.2H18.4M13.8 13.8H17.2" />
    </>
  ),
  'seal-check': (
    <>
      <circle cx="12" cy="12" r="8.8" fill="currentColor" fillOpacity="0.16" stroke="none" />
      <circle cx="12" cy="12" r="8.8" />
      <path d="M8.2 12.2L10.8 14.8L15.8 9.6" strokeWidth="1.9" />
    </>
  ),
  bank: (
    <>
      <path d="M3 9.5L12 4L21 9.5H3Z" fill="currentColor" fillOpacity="0.18" stroke="none" />
      <path d="M3 9.5L12 4L21 9.5H3Z" />
      <path d="M5.5 9.5V17M9.8 9.5V17M14.2 9.5V17M18.5 9.5V17" />
      <path d="M3.5 17H20.5M2.5 20H21.5" />
    </>
  ),
};

export function Upload(props) {
  return (
    <Svg {...props}>
      <path d="M4 16.5V19C4 20.1 4.9 21 6 21H18C19.1 21 20 20.1 20 19V16.5H4Z" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <path d="M4 15.5V18.8C4 19.9 4.9 20.8 6 20.8H18C19.1 20.8 20 19.9 20 18.8V15.5" />
      <path d="M12 15.5V4M7.5 8.5L12 4L16.5 8.5" />
    </Svg>
  );
}

export function Download(props) {
  return (
    <Svg {...props}>
      <path d="M4 16.5V19C4 20.1 4.9 21 6 21H18C19.1 21 20 20.1 20 19V16.5H4Z" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <path d="M4 15.5V18.8C4 19.9 4.9 20.8 6 20.8H18C19.1 20.8 20 19.9 20 18.8V15.5" />
      <path d="M12 4V15.5M7.5 11L12 15.5L16.5 11" />
    </Svg>
  );
}

export function Sparkles(props) {
  return (
    <Svg {...props}>
      <path d="M12 3L13.9 8.6L19.5 10.5L13.9 12.4L12 18L10.1 12.4L4.5 10.5L10.1 8.6L12 3Z" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <path d="M12 3L13.9 8.6L19.5 10.5L13.9 12.4L12 18L10.1 12.4L4.5 10.5L10.1 8.6L12 3Z" />
      <path d="M18.5 16L19.2 18L21.2 18.7L19.2 19.4L18.5 21.4L17.8 19.4L15.8 18.7L17.8 18L18.5 16Z" />
    </Svg>
  );
}

export function Send(props) {
  return (
    <Svg {...props}>
      <path d="M21 3L10 14" />
      <path d="M21 3L14.2 21L10 14L3 9.8L21 3Z" fill="currentColor" fillOpacity="0.12" stroke="none" />
      <path d="M21 3L14.2 21L10 14L3 9.8L21 3Z" />
    </Svg>
  );
}

export function LibEmblem({ name = 'books', className = 'h-5 w-5 text-brand' }) {
  return (
    <Svg className={className} strokeWidth={1.75}>
      {EMBLEMS[name] || EMBLEMS.books}
    </Svg>
  );
}
