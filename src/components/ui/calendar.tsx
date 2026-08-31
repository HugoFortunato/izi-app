"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  DayPicker,
  type DayPickerMultipleProps,
  type DayPickerSingleProps,
} from "react-day-picker";
import { ptBR } from "date-fns/locale";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

const baseClassNames: Record<string, string> = {
  months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
  month: "space-y-4",
  caption: "flex justify-center pt-1 relative items-center",
  caption_label: "text-sm font-medium",
  nav: "space-x-1 flex items-center",
  nav_button: cn(
    buttonVariants({ variant: "outline" }),
    "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100"
  ),
  nav_button_previous: "absolute left-1",
  nav_button_next: "absolute right-1",
  table: "w-full border-collapse space-y-1",
  head_row: "flex",
  head_cell: "text-gray-500 rounded-md w-9 font-normal text-[0.8rem]",
  row: "flex w-full mt-2",
  cell: "h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected].day-range-end)]:rounded-r-md [&:has([aria-selected].day-outside)]:bg-gray-100/50 [&:has([aria-selected])]:bg-gray-100 first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
  day: cn(
    buttonVariants({ variant: "ghost" }),
    "h-9 w-9 p-0 font-normal aria-selected:opacity-100"
  ),
  day_range_end: "day-range-end",
  day_selected:
    "bg-gray-900 text-white hover:bg-gray-900 hover:text-white focus:bg-gray-900 focus:text-white",
  day_today: "bg-gray-100 text-gray-900",
  day_outside:
    "day-outside text-gray-400 opacity-50 aria-selected:bg-gray-100/50 aria-selected:text-gray-400 aria-selected:opacity-30",
  day_disabled: "text-gray-400 opacity-50",
  day_range_middle: "aria-selected:bg-gray-100 aria-selected:text-gray-900",
  day_hidden: "invisible",
};

const dayPickerComponents = {
  IconLeft: () => <ChevronLeft className="h-4 w-4" />,
  IconRight: () => <ChevronRight className="h-4 w-4" />,
};

export type CalendarProps = Omit<DayPickerSingleProps, "mode"> & {
  className?: string;
  classNames?: Record<string, string>;
  showOutsideDays?: boolean;
};

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      mode="single"
      locale={ptBR}
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      classNames={{ ...baseClassNames, ...classNames }}
      components={dayPickerComponents}
      {...props}
    />
  );
}
Calendar.displayName = "Calendar";

export type CalendarMultipleProps = Omit<DayPickerMultipleProps, "mode"> & {
  className?: string;
  classNames?: Record<string, string>;
  showOutsideDays?: boolean;
};

function CalendarMultiple({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarMultipleProps) {
  return (
    <DayPicker
      mode="multiple"
      locale={ptBR}
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      classNames={{ ...baseClassNames, ...classNames }}
      components={dayPickerComponents}
      {...props}
    />
  );
}
CalendarMultiple.displayName = "CalendarMultiple";

export { Calendar, CalendarMultiple };
