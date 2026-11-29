import React from "react";

export function AirAwareLogo({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="36"
        height="36"
        rx="10"
        className="fill-sky-600 dark:fill-sky-500"
      />
      <circle
        cx="20"
        cy="20"
        r="11.5"
        stroke="white"
        strokeOpacity="0.28"
        strokeWidth="1.5"
      />
      <path
        d="M11 19.5C13.8 15.5 17.5 14.5 21 16.2C23.8 17.6 26.2 17.1 29 14"
        stroke="white"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M11 25C14.2 21.8 18 21.2 21.5 22.8C24.3 24.1 26.8 23.4 29 20.5"
        stroke="#A7F3D0"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="28.5" cy="14" r="2.2" fill="#A7F3D0" />
    </svg>
  );
}
