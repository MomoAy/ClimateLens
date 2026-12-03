
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const menuItems = [
  { name: "Overview", path: "/", icon: "◫" },
  { name: "Climate Charts", path: "/charts", icon: "▥" },
  { name: "World Map", path: "/map", icon: "◎" },
  { name: "Climate Search", path: "/search", icon: "⌕" },
  { name: "Country Comparison", path: "/compare", icon: "⇄" },
  { name: "Forecasts", path: "/forecast", icon: "↗" },
  { name: "Data Export", path: "/export", icon: "⇩" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed left-5 top-5 z-[60] rounded-lg bg-[#102b24] px-4 py-2 text-xl text-white shadow-lg hover:bg-[#1b493b]"
        aria-label="Toggle menu"
      >
        {isOpen ? "✕" : "☰"}
      </button>

      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-40 bg-black/40"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col bg-[#102b24] px-[18px] py-7 text-white shadow-2xl transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-12 mt-12">
          <h1 className="text-2xl font-bold tracking-wide">
            Climate Lens
          </h1>
          <p className="mt-2 text-xs tracking-widest text-emerald-300">
            CLIMATE INTELLIGENCE
          </p>
        </div>

        <nav className="flex flex-col gap-3">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              href={item.path}
              onClick={() => setIsOpen(false)}
              className={`flex items-center gap-4 rounded-xl px-4 py-3 transition ${
                pathname === item.path
                  ? "bg-[#24634d] text-white"
                  : "text-gray-300 hover:bg-[#1b493b] hover:text-white"
              }`}
            >
              <span className="text-xl">{item.icon}</span>
              <span className="text-sm font-medium">{item.name}</span>
            </Link>
          ))}
        </nav>

        <div className="mt-auto border-t border-white/10 pt-5 text-xs text-gray-400">
          Climate Lens © 2026
        </div>
      </aside>
    </>
  );
}
