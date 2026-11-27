import { useMemo, useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";

export interface ComboOption {
  value: string;
  label: string;
  meta?: string;
  keywords?: string;
  baja?: boolean;
  disabled?: boolean;
}

interface SearchComboboxProps {
  options: ComboOption[];
  value: string | null;
  onChange: (value: string) => void;
  placeholder: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  ariaLabel: string;
}

export function SearchCombobox({
  options,
  value,
  onChange,
  placeholder,
  searchPlaceholder = "Buscar...",
  emptyText = "Sin resultados",
  disabled = false,
  ariaLabel,
}: SearchComboboxProps) {
  const [open, setOpen] = useState(false);
  const seleccionada = useMemo(() => options.find((o) => o.value === value), [options, value]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label={ariaLabel}
          disabled={disabled}
          className={cn(
            "h-11 w-full justify-between gap-2 bg-card px-3 text-left font-normal",
            !seleccionada && "text-muted-foreground",
          )}
        >
          <span className="truncate">
            {seleccionada ? seleccionada.label : placeholder}
          </span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] min-w-[18rem] p-0"
      >
        <Command
          filter={(itemValue, search) =>
            itemValue.toLowerCase().includes(search.toLowerCase()) ? 1 : 0
          }
        >
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{emptyText}</CommandEmpty>
            {options.map((option) => (
              <CommandItem
                key={option.value}
                value={`${option.label} ${option.meta ?? ""} ${option.keywords ?? ""}`}
                disabled={option.disabled}
                onSelect={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className="gap-2"
              >
                <Check
                  className={cn(
                    "h-4 w-4 shrink-0 text-brand",
                    option.value === value ? "opacity-100" : "opacity-0",
                  )}
                />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate">{option.label}</span>
                  {option.meta ? (
                    <span className="truncate text-xs text-muted-foreground">{option.meta}</span>
                  ) : null}
                </span>
                {option.baja ? (
                  <Badge
                    variant="outline"
                    className="ml-1 shrink-0 border-warning/40 bg-warning/10 text-[10px] font-semibold uppercase tracking-wide text-warning"
                  >
                    Baja
                  </Badge>
                ) : null}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
