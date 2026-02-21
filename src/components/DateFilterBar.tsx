import { useMemo, useState } from "react";
import { Calendar, CalendarDays, CalendarRange, ArrowRight } from "lucide-react";
import { format, parse, isValid, isBefore, isAfter } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface DateFilter {
  type: "all" | "year" | "month" | "day" | "range";
  year?: string;
  month?: string;
  day?: string;
  rangeFrom?: string;
  rangeTo?: string;
}

interface DateFilterBarProps {
  dates: string[];
  filter: DateFilter;
  onFilterChange: (filter: DateFilter) => void;
}

function parseDateParts(dateStr: string) {
  const parts = dateStr.split("/");
  if (parts.length === 3) {
    return { day: parts[0], month: parts[1], year: parts[2] };
  }
  return null;
}

const MONTH_NAMES: Record<string, string> = {
  "01": "Janeiro",
  "02": "Fevereiro",
  "03": "Março",
  "04": "Abril",
  "05": "Maio",
  "06": "Junho",
  "07": "Julho",
  "08": "Agosto",
  "09": "Setembro",
  "10": "Outubro",
  "11": "Novembro",
  "12": "Dezembro",
};

const DateFilterBar = ({ dates, filter, onFilterChange }: DateFilterBarProps) => {
  const [fromOpen, setFromOpen] = useState(false);
  const [toOpen, setToOpen] = useState(false);

  const parsed = useMemo(() => {
    const set = new Map<string, { day: string; month: string; year: string }>();
    dates.forEach((d) => {
      const p = parseDateParts(d);
      if (p) set.set(d, p);
    });
    return set;
  }, [dates]);

  const years = useMemo(() => {
    const s = new Set<string>();
    parsed.forEach((v) => s.add(v.year));
    return Array.from(s).sort();
  }, [parsed]);

  const months = useMemo(() => {
    if (!filter.year) return [];
    const s = new Set<string>();
    parsed.forEach((v) => {
      if (v.year === filter.year) s.add(v.month);
    });
    return Array.from(s).sort();
  }, [parsed, filter.year]);

  const days = useMemo(() => {
    if (!filter.year || !filter.month) return [];
    const s = new Set<string>();
    parsed.forEach((v) => {
      if (v.year === filter.year && v.month === filter.month) s.add(v.day);
    });
    return Array.from(s).sort();
  }, [parsed, filter.year, filter.month]);

  const fromDate = useMemo(() => {
    if (!filter.rangeFrom) return undefined;
    const d = parse(filter.rangeFrom, "dd/MM/yyyy", new Date());
    return isValid(d) ? d : undefined;
  }, [filter.rangeFrom]);

  const toDate = useMemo(() => {
    if (!filter.rangeTo) return undefined;
    const d = parse(filter.rangeTo, "dd/MM/yyyy", new Date());
    return isValid(d) ? d : undefined;
  }, [filter.rangeTo]);

  return (
    <div className="flex flex-wrap items-center gap-3 mb-6 p-4 bg-card rounded-lg border border-border shadow-sm">
      <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <CalendarRange className="h-4 w-4 text-primary" />
        Filtrar por período:
      </div>

      {/* Period type */}
      <Select
        value={filter.type}
        onValueChange={(val) => {
          const type = val as DateFilter["type"];
          if (type === "all") onFilterChange({ type: "all" });
          else if (type === "range") onFilterChange({ type: "range" });
          else onFilterChange({ type, year: filter.year || years[0] });
        }}
      >
        <SelectTrigger className="w-[140px] h-9 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Tudo</SelectItem>
          <SelectItem value="year">Por Ano</SelectItem>
          <SelectItem value="month">Por Mês</SelectItem>
          <SelectItem value="day">Por Dia</SelectItem>
          <SelectItem value="range">Intervalo</SelectItem>
        </SelectContent>
      </Select>

      {/* Year */}
      {(filter.type === "year" || filter.type === "month" || filter.type === "day") && (
        <Select
          value={filter.year || ""}
          onValueChange={(val) =>
            onFilterChange({ ...filter, year: val, month: undefined, day: undefined })
          }
        >
          <SelectTrigger className="w-[100px] h-9 text-xs">
            <Calendar className="h-3.5 w-3.5 mr-1 text-muted-foreground" />
            <SelectValue placeholder="Ano" />
          </SelectTrigger>
          <SelectContent>
            {years.map((y) => (
              <SelectItem key={y} value={y}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Month */}
      {(filter.type === "month" || filter.type === "day") && filter.year && (
        <Select
          value={filter.month || ""}
          onValueChange={(val) =>
            onFilterChange({ ...filter, month: val, day: undefined })
          }
        >
          <SelectTrigger className="w-[140px] h-9 text-xs">
            <CalendarDays className="h-3.5 w-3.5 mr-1 text-muted-foreground" />
            <SelectValue placeholder="Mês" />
          </SelectTrigger>
          <SelectContent>
            {months.map((m) => (
              <SelectItem key={m} value={m}>{MONTH_NAMES[m] || m}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Day */}
      {filter.type === "day" && filter.year && filter.month && (
        <Select
          value={filter.day || ""}
          onValueChange={(val) => onFilterChange({ ...filter, day: val })}
        >
          <SelectTrigger className="w-[90px] h-9 text-xs">
            <SelectValue placeholder="Dia" />
          </SelectTrigger>
          <SelectContent>
            {days.map((d) => (
              <SelectItem key={d} value={d}>{d}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Range pickers */}
      {filter.type === "range" && (
        <div className="flex items-center gap-2">
          <Popover open={fromOpen} onOpenChange={setFromOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" className={cn("h-9 text-xs w-[140px] justify-start", !fromDate && "text-muted-foreground")}>
                <Calendar className="h-3.5 w-3.5 mr-1" />
                {fromDate ? format(fromDate, "dd/MM/yyyy") : "Data início"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <CalendarComponent
                mode="single"
                selected={fromDate}
                onSelect={(d) => {
                  if (d) onFilterChange({ ...filter, rangeFrom: format(d, "dd/MM/yyyy") });
                  setFromOpen(false);
                }}
                className={cn("p-3 pointer-events-auto")}
                locale={ptBR}
              />
            </PopoverContent>
          </Popover>

          <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />

          <Popover open={toOpen} onOpenChange={setToOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" className={cn("h-9 text-xs w-[140px] justify-start", !toDate && "text-muted-foreground")}>
                <Calendar className="h-3.5 w-3.5 mr-1" />
                {toDate ? format(toDate, "dd/MM/yyyy") : "Data fim"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <CalendarComponent
                mode="single"
                selected={toDate}
                onSelect={(d) => {
                  if (d) onFilterChange({ ...filter, rangeTo: format(d, "dd/MM/yyyy") });
                  setToOpen(false);
                }}
                disabled={(d) => (fromDate ? isBefore(d, fromDate) : false)}
                className={cn("p-3 pointer-events-auto")}
                locale={ptBR}
              />
            </PopoverContent>
          </Popover>
        </div>
      )}

      {filter.type !== "all" && (
        <button
          onClick={() => onFilterChange({ type: "all" })}
          className="text-xs text-primary hover:underline ml-1"
        >
          Limpar filtro
        </button>
      )}
    </div>
  );
};

export default DateFilterBar;
