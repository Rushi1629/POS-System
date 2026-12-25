"use client";

import { useState } from "react";
import { Clock, LoaderCircle, Printer } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  useFetchKitchenTicketById,
  useFetchKitchenTickets,
} from "@/client/hooks/useOrder";
import { KitchenTicket } from "@/types/order-types";
import { OrderAdminChef } from "@/types/order-types";
import { fmtDate } from "@/utils/utils";
import KitchenPrintDialog from "@/components/KitchenPrintDialog";

type KitchenTicketDialogProps = {
  order: OrderAdminChef;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const KitchenTicketDialog = ({
  order,
  open,
  onOpenChange,
}: KitchenTicketDialogProps) => {
  const [selectedTicket, setSelectedTicket] = useState<KitchenTicket | null>(
    null,
  );
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const {
    data: ticketsResponse,
    isLoading,
    isError,
  } = useFetchKitchenTickets(order.orderId, open);
  const {
    mutateAsync: fetchTicketById,
    isPending: isFetchingTicket,
  } = useFetchKitchenTicketById();

  const tickets = ticketsResponse?.data ?? [];

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setSelectedTicket(null);
      setShowPrintPreview(false);
    }
    onOpenChange(nextOpen);
  };

  const handleViewTicket = async (ticketId: string) => {
    try {
      const response = await fetchTicketById(ticketId);
      if (!response.data) {
        toast.info(response.message);
        return;
      }

      setSelectedTicket(response.data);
      setShowPrintPreview(true);
      toast.success(response.message);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not fetch the kitchen ticket.",
      );
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Printer className="h-5 w-5 text-primary" />
            Kitchen Prints
          </DialogTitle>
          <DialogDescription>
            View generated kitchen tickets and fetch one for reprinting.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 no-scrollbar">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              <LoaderCircle className="h-4 w-4 animate-spin" />
              Loading kitchen tickets...
            </div>
          ) : isError ? (
            <p className="py-10 text-center text-sm text-destructive">
              Could not load kitchen tickets.
            </p>
          ) : tickets.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No kitchen tickets have been printed for this order.
            </p>
          ) : (
            tickets.map((ticket) => (
              <div
                key={ticket.ticketId}
                className="rounded-xl border border-border p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">Ticket #{ticket.ticketNo}</p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {fmtDate(ticket.printedAt)}
                    </p>
                  </div>
                </div>

                <div className="mt-3 divide-y divide-border rounded-lg border border-border">
                  {ticket.items.orderItems.map((item, index) => (
                    <div
                      key={`${ticket.ticketId}-${item.orderItemId}-${index}`}
                      className="flex items-center justify-between gap-3 p-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium">
                          {item.quantity} × {item.menuItemName}
                        </p>
                        {item.notes && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Note: {item.notes}
                          </p>
                        )}
                      </div>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        disabled={isFetchingTicket}
                        onClick={() => handleViewTicket(ticket.ticketId)}
                        title="Fetch ticket for reprinting"
                        aria-label={`Fetch ticket ${ticket.ticketNo} for reprinting`}
                      >
                        <Printer className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

      </DialogContent>
      </Dialog>

      <KitchenPrintDialog
        order={order}
        tickets={selectedTicket ? [selectedTicket] : []}
        open={showPrintPreview}
        onOpenChange={setShowPrintPreview}
      />
    </>
  );
};

export default KitchenTicketDialog;
