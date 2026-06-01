"use client";

import { useEffect, useRef, useState } from "react";

interface ScrollPickerProps {
  value: string;
  onChange: (value: string) => void;
  type: "time" | "date";
  min?: string;
  disabled?: boolean;
  required?: boolean;
}

export function ScrollPicker({ value, onChange, type, min, disabled, required }: ScrollPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (type === "time") {
    return <TimeScrollPicker value={value} onChange={onChange} disabled={disabled} />;
  }

  return (
    <DateScrollPicker
      value={value}
      onChange={onChange}
      min={min}
      disabled={disabled}
      required={required}
      isOpen={isOpen}
      setIsOpen={setIsOpen}
    />
  );
}

function TimeScrollPicker({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <input
      type="time"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className="w-full rounded-md border-2 border-orange-500 bg-white px-3 py-2.5 text-sm font-medium text-zinc-950 shadow-md transition-all duration-200 focus:border-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-400 hover:border-orange-600 hover:shadow-lg disabled:bg-zinc-100 disabled:opacity-50"
    />
  );
}

function DateScrollPicker({
  value,
  onChange,
  min,
  disabled,
  required,
  isOpen,
  setIsOpen,
}: {
  value: string;
  onChange: (value: string) => void;
  min?: string;
  disabled?: boolean;
  required?: boolean;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}) {
  const today = new Date();
  const minDate = min ? new Date(min) : today;
  const maxDate = new Date(today.getFullYear() + 2, today.getMonth(), today.getDate());
  
  const [selectedDate, setSelectedDate] = useState(value ? new Date(value) : today);
  
  const daysInRange = Math.ceil((maxDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24));
  
  const handleDateScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const div = e.currentTarget;
    const itemHeight = 40;
    const scrollPos = div.scrollTop + div.clientHeight / 2;
    const index = Math.round(scrollPos / itemHeight);
    
    const newDate = new Date(minDate);
    newDate.setDate(newDate.getDate() + index);
    setSelectedDate(newDate);
    onChange(newDate.toISOString().split('T')[0]);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full rounded-md border-2 border-orange-500 bg-white px-3 py-2.5 text-sm font-medium text-zinc-950 shadow-md transition-all duration-200 hover:border-orange-600 hover:shadow-lg"
      >
        {value ? new Date(value).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : "Choose date"}
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setIsOpen(false)} />
      )}
      {isOpen && (
        <div className="fixed bottom-1/4 left-1/2 -translate-x-1/2 bg-white rounded-lg border-2 border-orange-500 shadow-2xl z-50 p-4 w-80 max-w-[90vw]">
          <div className="flex flex-col">
            <label className="text-xs font-bold text-orange-900 mb-2">Pick Date</label>
            <div
              onScroll={handleDateScroll}
              className="h-40 overflow-y-scroll snap-y snap-mandatory scroll-smooth bg-white rounded"
              style={{ scrollBehavior: "smooth" }}
            >
              <div className="h-12" />
              {Array.from({ length: daysInRange }, (_, i) => {
                const date = new Date(minDate);
                date.setDate(date.getDate() + i);
                const isSelected = date.toISOString().split('T')[0] === value;
                
                return (
                  <div
                    key={i}
                    className={`h-10 flex items-center justify-center font-bold snap-center transition-all duration-200 px-2 ${
                      isSelected
                        ? "text-white text-lg scale-110 bg-orange-600 rounded"
                        : "text-zinc-600 text-sm opacity-60"
                    }`}
                  >
                    {date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </div>
                );
              })}
              <div className="h-12" />
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="w-full mt-3 rounded-md bg-orange-600 text-white px-3 py-2 text-sm font-semibold hover:bg-orange-700 transition-all"
          >
            Confirm
          </button>
        </div>
      )}
    </div>
  );
}
