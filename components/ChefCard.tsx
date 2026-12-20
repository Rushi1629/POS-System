"use client";
import { ItemStatus, KOrder, NEXT, STATUS_STYLES } from "@/types/chef-types";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ArrowRight, Check, Clock, Loader2, StickyNote, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const ChefCard = ({
  order,
  onAdvance,
  onBumpAll,
  onCancel,
  loadingItems,
  isBumpAllPending,
}: {
  order: KOrder;
  onAdvance: (itemId: number) => void;
  onCancel: (itemId: number) => void;
  loadingItems: { [key: number]: "advance" | "cancel" };
  isBumpAllPending: boolean;
  onBumpAll: (orderId: number) => void;
}) => {
  const allServed = order.items.every((i) => i.status === "SERVED");
  const headerTone = STATUS_STYLES[order.status as ItemStatus];
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-shadow hover:shadow-md">
      <div
        className={cn(
          "absolute inset-x-0 top-0 h-[0.9px] bg-linear-to-r",
          headerTone.accent,
        )}
      />

      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold tracking-tight">{order.table}</h3>
            <Badge variant="outline" className={cn("border", headerTone.chip)}>
              {headerTone.label}
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {order.orderNumber}
          </p>
        </div>
        <div className="flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />
          {order.placedAt}
        </div>
      </div>

      <div className="mt-4 space-y-2 px-5">
        {order.items.map((item) => {
          const s = STATUS_STYLES[item.status];
          const next = NEXT[item.status];
          const isCancelled = item.isCancelled;

          const isItemCancelled = item.status === "CANCELLED" || isCancelled;

          const isCancelLoading = loadingItems[item.id] === "cancel";

          const isAdvanceLoading = loadingItems[item.id] === "advance";

          return (
            <div
              key={item.id}
              className="group/item flex flex-wrap items-center gap-2 rounded-xl border border-border/60 bg-muted/40 p-3 transition-colors hover:bg-muted sm:gap-3"
            >
              <span className={cn("h-2 w-2 shrink-0 rounded-full", s.dot)} />

              {/* Menu name and quantity */}
              <div className="min-w-0 flex-[1_1_55%]">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <p
                    className={cn(
                      "min-w-0 whitespace-normal wrap-break-word text-sm font-semibold",
                      isItemCancelled &&
                        "line-through text-muted-foreground opacity-70",
                    )}
                  >
                    {item.name}
                  </p>

                  <span className="shrink-0 whitespace-nowrap text-xs font-medium text-muted-foreground">
                    ×{item.qty}
                  </span>

                  {isCancelled && (
                    <span className="shrink-0 text-[10px] font-semibold text-red-500">
                      Cancelled
                    </span>
                  )}
                </div>

                {item.note && (
                  <p className="mt-0.5 flex items-start gap-1 wrap-break-word text-[11px] text-amber-600 dark:text-amber-300">
                    <StickyNote className="mt-0.5 h-3 w-3 shrink-0" />
                    {item.note}
                  </p>
                )}
              </div>

              {/* Status */}
              <div className="ml-auto shrink-0">
                <Badge variant="outline" className={cn("border", s.chip)}>
                  {s.label}
                </Badge>
              </div>

              {/* Action buttons */}
              <div className="flex shrink-0 items-center gap-1">
                {!isCancelled && (
                  <Button
                    disabled={!!loadingItems[item.id]}
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 rounded-full text-red-500 hover:bg-red-100"
                    onClick={() => onCancel(item.id)}
                  >
                    {isCancelLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <X className="h-4 w-4" />
                    )}
                  </Button>
                )}

                {next && (
                  <Button
                    disabled={!!loadingItems[item.id]}
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 rounded-full hover:bg-primary/10 hover:text-primary"
                    onClick={() => onAdvance(item.id)}
                  >
                    {isAdvanceLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ArrowRight className="h-4 w-4" />
                    )}
                  </Button>
                )}

                {!next && !isCancelled && (
                  <div className="flex h-7 w-7 items-center justify-center text-muted-foreground">
                    <Check className="h-4 w-4" />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-border/60 px-5 py-3">
        <p className="text-xs text-muted-foreground">
          {order.items.length} items
        </p>
        <Button
          size="sm"
          variant={allServed ? "outline" : "default"}
          disabled={allServed || isBumpAllPending}
          onClick={() => onBumpAll(order.id)}
          className="h-8 rounded-full"
        >
          {isBumpAllPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <>
              {allServed ? "Completed" : "Bump all"}
              {!allServed && <ArrowRight className="ml-1 h-3.5 w-3.5" />}
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

export default ChefCard;
