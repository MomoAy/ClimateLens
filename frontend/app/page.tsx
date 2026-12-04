
"use client";

import { useState } from "react";
import Link from "next/link";

const slides = [
  {
    label: "CLIMATE DATA EXPLORER",
    title: "Understand our planet.",
    highlight: "Explore its future.",
    description:
      "Discover climate patterns, explore environmental changes and understand our changing planet through data.",
    button: "Explore Climate Data",
    href: "/charts",
    image:
      "https://images.unsplash.com/photo-1448375240586-882707db888b?w=1600",
  },
  {
    label: "GLOBAL CLIMATE INSIGHTS",
    title: "One planet.",
    highlight: "Many climate stories.",
    description:
      "Explore countries around the world and discover how temperature and rainfall patterns differ across regions.",
    button: "Explore World Map",
    href: "/map",
    image:
      "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1600",
  },
  {
    label: "FUTURE OF OUR PLANET",
    title: "Look beyond",
    highlight: "the present.",
    description:
      "Explore climate trends and sample forecasts to understand possible future environmental changes.",
    button: "View Forecasts",
    href: "/forecast",
    image:
      "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1600",
  },
];

const features = [
  {
    title: "Climate Charts",
    description:
      "Explore temperature and rainfall patterns through interactive visualizations.",
    icon: "↗",
    href: "/charts",
  },
  {
    title: "World Map",
    description:
      "Discover climate information across different countries on an interactive map.",
    icon: "◎",
    href: "/map",
  },
  {
    title: "Climate Search",
    description:
      "Search for countries and explore their available climate information.",
    icon: "⌕",
    href: "/search",
  },
  {
    title: "Country Comparison",
    description:
      "Compare climate indicators and understand differences between countries.",
    icon: "⇄",
    href: "/compare",
  },
  {
    title: "Climate Forecasts",
    description:
      "Explore sample future climate trends and forecast visualizations.",
    icon: "⌁",
    href: "/forecast",
  },
  {
    title: "Data Export",
    description:
      "Download climate data for further analysis and research.",
    icon: "↓",
    href: "/export",
  },
];

export default function Home() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeFeature, setActiveFeature] = useState<number | null>(null);

  const currentSlide = slides[activeSlide];

  const previousSlide = () => {
    setActiveSlide((current) =>
      current === 0 ? slides.length - 1 : current - 1
    );
  };

  const nextSlide = () => {
    setActiveSlide((current) =>
      current === slides.length - 1 ? 0 : current + 1
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-12 pb-12">

      {/* SLIDING HERO */}
      <section
        className="relative flex min-h-[480px] items-center overflow-hidden rounded-3xl bg-[#123c30] bg-cover bg-center shadow-lg transition-all duration-500 md:min-h-[520px]"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(10,40,30,0.93), rgba(10,40,30,0.48)), url("${currentSlide.image}")`,
        }}
      >
        <div className="relative z-10 max-w-2xl px-8 py-16 text-white md:px-14">
          <p className="mb-5 text-xs font-bold tracking-[0.25em] text-emerald-300">
            {currentSlide.label}
          </p>

          <h1 className="text-4xl font-bold leading-tight md:text-6xl">
            {currentSlide.title}
            <br />
            <span className="text-emerald-300">
              {currentSlide.highlight}
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-7 text-gray-200">
            {currentSlide.description}
          </p>

          <Link
            href={currentSlide.href}
            className="mt-8 inline-flex rounded-xl bg-emerald-500 px-7 py-4 text-sm font-bold text-white transition hover:bg-emerald-400"
          >
            {currentSlide.button} →
          </Link>
        </div>

        {/* SLIDE COUNTER */}
        <div className="absolute right-8 top-8 text-sm font-semibold text-white/80">
          0{activeSlide + 1} / 0{slides.length}
        </div>

        {/* SLIDE CONTROLS */}
        <div className="absolute bottom-7 right-7 z-20 flex items-center gap-3 md:bottom-10 md:right-12">
          <button
            onClick={previousSlide}
            aria-label="Previous slide"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/40 text-xl text-white transition hover:bg-white hover:text-[#174d3c]"
          >
            ←
          </button>

          {slides.map((slide, index) => (
            <button
              key={slide.label}
              onClick={() => setActiveSlide(index)}
              aria-label={`Go to slide ${index + 1}`}
              className={`h-2.5 rounded-full transition-all ${
                activeSlide === index
                  ? "w-8 bg-emerald-400"
                  : "w-2.5 bg-white/60 hover:bg-white"
              }`}
            />
          ))}

          <button
            onClick={nextSlide}
            aria-label="Next slide"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/40 text-xl text-white transition hover:bg-white hover:text-[#174d3c]"
          >
            →
          </button>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="text-center">
        <p className="text-xs font-bold tracking-[0.25em] text-emerald-700">
          DISCOVER CLIMATE LENS
        </p>

        <h2 className="mt-3 text-3xl font-bold text-[#183b32]">
          Explore. Compare. Understand.
        </h2>

        <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-gray-500">
          Everything you need to explore climate information,
          visualize environmental patterns and discover insights
          from different parts of the world.
        </p>
      </section>

      {/* INTERACTIVE FEATURE CARDS */}
      <section>
        <div className="mb-6">
          <p className="text-xs font-bold tracking-[0.2em] text-emerald-700">
            EXPLORE OUR TOOLS
          </p>

          <h2 className="mt-2 text-2xl font-bold text-[#183b32]">
            What would you like to explore?
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Select a feature to discover more.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              onMouseEnter={() => setActiveFeature(index)}
              onMouseLeave={() => setActiveFeature(null)}
              className={`group rounded-2xl border bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${
                activeFeature === index
                  ? "border-emerald-400 shadow-md"
                  : "border-emerald-100"
              }`}
            >
              <button
                type="button"
                onClick={() =>
                  setActiveFeature(
                    activeFeature === index ? null : index
                  )
                }
                aria-expanded={activeFeature === index}
                className="w-full text-left"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-emerald-50 text-3xl font-bold text-emerald-700 transition group-hover:bg-emerald-100">
                    {feature.icon}
                  </div>

                  <span className="text-xl text-emerald-700 transition group-hover:translate-x-1">
                    →
                  </span>
                </div>

                <h3 className="mt-6 text-lg font-bold text-[#183b32]">
                  {feature.title}
                </h3>

                <p className="mt-2 text-sm text-gray-500">
                  {activeFeature === index
                    ? feature.description
                    : "Touch or hover to discover more."}
                </p>
              </button>

              {activeFeature === index && (
                <div className="mt-5 border-t border-emerald-100 pt-4">
                  <Link
                    href={feature.href}
                    className="text-sm font-bold text-emerald-700 hover:text-emerald-900"
                  >
                    Explore {feature.title} →
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* BOTTOM BANNER */}
      <section className="rounded-3xl bg-[#eaf4ed] px-8 py-10 md:px-12">
        <p className="text-xs font-bold tracking-[0.2em] text-emerald-700">
          THE CLIMATE LENS EXPERIENCE
        </p>

        <h2 className="mt-3 text-2xl font-bold text-[#183b32]">
          See the bigger picture.
        </h2>

        <p className="mt-3 max-w-2xl text-sm leading-7 text-gray-600">
          Explore climate information through data, maps and
          visualizations — all in one place.
        </p>

        <Link
          href="/search"
          className="mt-6 inline-flex rounded-xl bg-[#174d3c] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#103b2e]"
        >
          Start exploring →
        </Link>
      </section>

    </div>
  );
}
