import type { ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface DetalleItem {
  label: string;
  value: ReactNode;
}

interface DetalleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  items: DetalleItem[];
  children?: ReactNode;
}

export function DetalleDialog({
  open,
  onOpenChange,
  title,
  subtitle,
  items,
  children,
}: DetalleDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {subtitle ? <DialogDescription>{subtitle}</DialogDescription> : null}
        </DialogHeader>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
          {items.map((item) => (
            <div key={item.label} className="space-y-0.5">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                {item.label}
              </dt>
              <dd className="break-words text-sm">{item.value}</dd>
            </div>
          ))}
        </dl>
        {children ? <div className="space-y-3 border-t pt-4">{children}</div> : null}
      </DialogContent>
    </Dialog>
  );
}
