import { cn } from "@/lib/utils";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  ChevronDown,
  CreditCard,
  Drumstick,
  Eye,
  Leaf,
  List,
  LoaderCircle,
  Printer,
  Receipt,
  StickyNote,
  Table2,
  Utensils,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { fmt } from "@/utils/utils";
import { OrderAdminChef, PAY_META, STATUS_META, TYPE_META } from "@/types/order-types";
import { Badge } from "@/components/ui/badge";
import BillRow from "@/components/BillRow";
import KitchenTicketDialog from "@/components/KitchenTicketDialog";
import KitchenPrintDialog from "@/components/KitchenPrintDialog";
import { useGenerateKitchenTicket } from "@/client/hooks/useOrder";
import { toast } from "sonner";
import { KitchenTicket } from "@/types/order-types";

function OrderCard({ order, onView }: { order: OrderAdminChef; onView: () => void }) {
  const [open, setOpen] = useState(false);
  const [showKitchenTickets, setShowKitchenTickets] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [printTickets, setPrintTickets] = useState<KitchenTicket[]>([]);
  const { mutateAsync: generateKitchenTicket, isPending: isPreparingPrint } =
    useGenerateKitchenTicket();
  const status = STATUS_META[order.orderStatus];
  
  const totalQty = order.items.reduce((s, i) => s + i.quantity, 0);

  const handlePrintOrder = async () => {
    const printableQuantity = order.items
      .filter((item) => !item.isCancelled)
      .reduce((total, item) => total + item.quantity, 0);

    if (printableQuantity === 0) {
      toast.info("No printable items in this order.");
      return;
    }

    const tickets: KitchenTicket[] = [];

    try {
      for (let attempt = 0; attempt <= printableQuantity; attempt += 1) {
        const response = await generateKitchenTicket(order.orderId);

        if (response.data) {
          tickets.push(response.data);
          continue;
        }

        if (tickets.length === 0) {
          toast.info(response.message);
        }
        break;
      }

      if (tickets.length === 0) return;

      setPrintTickets(tickets);
      setShowPrintPreview(true);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not prepare the kitchen ticket.",
      );
    }
  };

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center">
        <div className="flex items-center gap-4 lg:w-70">
          <div
            className={cn(
              "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border",
              status?.cls,
            )}
          >
            <Receipt className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
            </div>
            <p className="mt-0.5 text-base font-bold">{order.orderNumber}</p>
            <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
              <Table2 className="h-3 w-3" /> Table Name {order.tableName}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:flex-1">
          <Badge
            variant="outline"
            className={cn("rounded-full border", TYPE_META[order.orderType])}
          >
            {order.orderType.replace("_", " ")}
          </Badge>
          <Badge
            variant="outline"
            className={cn("rounded-full border gap-1.5", status?.cls)}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", status?.dot)} />{" "}
            {status?.label}
          </Badge>
          <Badge
            variant="outline"
            className={cn(
              "rounded-full border gap-1.5",
              PAY_META[order.paymentStatus],
            )}
          >
            <CreditCard className="h-3 w-3" /> {order.paymentStatus}
          </Badge>
          <Badge variant="outline" className="rounded-full border-border">
            <Utensils className="mr-1 h-3 w-3" /> {totalQty} item
            {totalQty === 1 ? "" : "s"}
          </Badge>
          {order.notes && (
            <Badge
              variant="outline"
              className="rounded-full border-amber-500/30 bg-amber-500/10 text-amber-700"
            >
              <StickyNote className="mr-1 h-3 w-3" /> Note
            </Badge>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 lg:justify-end">
          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Total
            </p>
            <p className="text-xl font-bold tabular-nums text-primary">
              {fmt(order.totalAmount)}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Button
              size="icon"
              variant="ghost"
              className="h-9 w-9 rounded-lg"
              onClick={onView}
              title="View details"
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-9 w-9 rounded-lg"
              onClick={handlePrintOrder}
              disabled={isPreparingPrint}
              title="Print this order"
              aria-label="Print this order"
            >
              {isPreparingPrint ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Printer className="h-4 w-4" />
              )}
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-9 w-9 rounded-lg"
              onClick={() => setShowKitchenTickets(true)}
              title="View kitchen prints"
              aria-label="View kitchen prints"
            >
              <List className="h-4 w-4" />
            </Button>
            <CollapsibleTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                className="h-9 w-9 rounded-lg"
              >
                <ChevronDown
                  className={cn(
                    "h-4 w-4 transition-transform",
                    open && "rotate-180",
                  )}
                />
              </Button>
            </CollapsibleTrigger>
          </div>
        </div>
      </div>

      <CollapsibleContent>
        <div className="border-t border-border bg-muted/30 p-5">
          <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Items
              </p>
              <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                {order.items.map((i) => {
                  const isVeg = i.menuItem.menuType === "Veg";
                  return (
                    <div
                      key={i.orderItemId}
                      className={cn(
                        "flex items-start gap-3 p-3",
                        i.isCancelled && "opacity-60",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2",
                          isVeg ? "border-emerald-600" : "border-rose-600",
                        )}
                      >
                        {isVeg ? (
                          <Leaf className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Drumstick className="h-3 w-3 text-rose-600" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p
                            className={cn(
                              "truncate text-sm font-semibold",
                              i.isCancelled && "line-through",
                            )}
                          >
                            {i.menuItem.name}
                          </p>
                          <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                            ×{i.quantity}
                          </span>
                          {i.isCancelled && (
                            <Badge
                              variant="outline"
                              className="rounded-full border-rose-500/30 bg-rose-500/10 text-[10px] text-rose-600"
                            >
                              <XCircle className="mr-1 h-2.5 w-2.5" /> Cancelled
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                          {fmt(i.unitPrice)} each
                        </p>
                        {i.subMenuItem && (
                          <p className="mt-1 text-xs text-foreground/70">
                            <span className="font-medium">+ Add-on:</span>{" "}
                            {i.subMenuItem.name} ({fmt(i.subMenuItem.price)})
                          </p>
                        )}
                        <div className="mt-1 flex items-center gap-2">
                          {i.notes && (
                            <Badge className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-700">
                              <StickyNote className="h-3 w-3" /> {i.notes}
                            </Badge>
                          )}
                          {i.orderItemStatus && (
                            <Badge
                              variant="outline"
                              className={cn(
                                "mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                                STATUS_META[i.orderItemStatus]?.cls,
                              )}
                            >
                              <span
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  STATUS_META[i.orderItemStatus]?.dot,
                                )}
                              />
                              {STATUS_META[i.orderItemStatus]?.label || i.orderItemStatus}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <p className="shrink-0 text-sm font-bold tabular-nums">
                        {fmt(i.totalPrice)}
                      </p>
                    </div>
                  );
                })}
              </div>

              {order.notes && (
                <div className="rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                    <StickyNote className="h-3 w-3" /> Order Note
                  </p>
                  <p className="mt-1 text-sm text-foreground/80">
                    {order.notes}
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Bill Summary
              </p>
              <BillRow label="Subtotal" value={fmt(order.subtotal)} />
              <BillRow label="Tax" value={fmt(order.taxAmount)} />
              <BillRow label="Service" value={fmt(order.serviceCharge)} />
              {order.timeChargeAmount && (
                <BillRow
                  label="Time charge"
                  value={fmt(order.timeChargeAmount)}
                />
              )}
              <BillRow
                label="Discount"
                value={`- ${fmt(order.discountAmount)}`}
                negative
              />
              <div className="my-2 border-t border-dashed border-border" />
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Total</span>
                <span className="text-lg font-bold tabular-nums text-primary">
                  {fmt(order.totalAmount)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </CollapsibleContent>

      <KitchenTicketDialog
        order={order}
        open={showKitchenTickets}
        onOpenChange={setShowKitchenTickets}
      />

      <KitchenPrintDialog
        order={order}
        tickets={printTickets}
        open={showPrintPreview}
        onOpenChange={setShowPrintPreview}
      />
    </Collapsible>
  );
}

export default OrderCard;
