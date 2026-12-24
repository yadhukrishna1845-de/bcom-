import React from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

export default function Breadcrumbs({ items }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="mb-4 flex flex-wrap items-center gap-1.5 text-[12px] font-medium text-[#626879] dark:text-[#D4D7E5]"
    >
      {items.map((item, idx) => (
        <React.Fragment key={item.label}>
          {idx > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#626879]" />}
          {item.to ? (
            <Link to={item.to} className="transition hover:text-[#7957F5] dark:hover:text-[#FFFFFF]">
              {item.label}
            </Link>
          ) : (
            <span className="font-semibold text-[#10122F] dark:text-white">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}
