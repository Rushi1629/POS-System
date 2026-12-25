"use client";

import { useState } from "react";
import { Printer as PrinterIcon } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  KitchenTicket,
  KitchenTicketItem,
  OrderAdminChef,
} from "@/types/order-types";
import { fmtDate } from "@/utils/utils";

type ThermalSerialPort = {
  open: (options: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
  writable?: {
    getWriter: () => {
      write: (data: Uint8Array) => Promise<void>;
      releaseLock: () => void;
    };
  };
};

type ThermalSerial = {
  requestPort: () => Promise<ThermalSerialPort>;
};

type KitchenPrintDialogProps = {
  order: OrderAdminChef;
  tickets: KitchenTicket[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const KitchenPrintPreview = ({
  order,
  items,
}: {
  order: OrderAdminChef;
  items: KitchenTicketItem[];
}) => (
  <div className="w-full max-w-[320px] bg-white px-4 py-5 font-mono text-[11px] leading-relaxed text-black shadow-md">
    <div className="text-center">
      <div className="text-sm font-bold">KITCHEN TICKET</div>
      <div className="mt-1">{order.orderNumber}</div>
      <div>Table: {order.tableName}</div>
      <div>{fmtDate(new Date().toISOString())}</div>
      <div>{"=".repeat(32)}</div>
    </div>

    <div className="mt-3 space-y-2">
      {items.map((item, index) => (
        <div key={`${item.orderItemId}-${index}`}>
          <div className="flex justify-between gap-2 font-bold">
            <span>
              {item.quantity} × {item.menuItemName}
            </span>
            <span>{item.action}</span>
          </div>
          {item.notes && <div>Note: {item.notes}</div>}
          {item.subMenuItems.map((subItem, subIndex) => (
            <div
              key={`${item.orderItemId}-sub-${subIndex}`}
              className="pl-3"
            >
              + {subItem.subMenuItemName ?? "Add-on"} ×{" "}
              {subItem.quantity ?? 1}
            </div>
          ))}
        </div>
      ))}
    </div>

    <div className="mt-3 border-t border-dashed border-black pt-2 text-center">
      Secret Cafe Kitchen
    </div>
  </div>
);

const KitchenPrintDialog = ({
  order,
  tickets,
  open,
  onOpenChange,
}: KitchenPrintDialogProps) => {
  const [isPrinting, setIsPrinting] = useState(false);
  const items = tickets.flatMap((ticket) => ticket.items.orderItems);

  const printKitchenTicket = async () => {
    const serial = (navigator as Navigator & { serial?: ThermalSerial }).serial;
    if (!serial) {
      toast.error(
        "Thermal printing requires a browser with Web Serial support.",
      );
      return;
    }

    setIsPrinting(true);
    let port: ThermalSerialPort | undefined;
    let writer:
      | ReturnType<NonNullable<ThermalSerialPort["writable"]>["getWriter"]>
      | undefined;

    try {
      port = await serial.requestPort();
      await port.open({ baudRate: 9600 });
      if (!port.writable) {
        throw new Error(
          "The selected printer does not provide a writable connection.",
        );
      }
      writer = port.writable.getWriter();

      const { Br, Cut, Line, Printer, Row, Text, render } = await import(
        "react-thermal-printer"
      );
      const data = await render(
        <Printer type="epson" width={42}>
          <Text align="center" bold>
            KITCHEN TICKET
          </Text>
          <Text align="center">{order.orderNumber}</Text>
          <Text align="center">Table: {order.tableName}</Text>
          <Text align="center">{fmtDate(new Date().toISOString())}</Text>
          <Line />
          <Text bold>ITEMS</Text>
          {items.map((item, index) => (
            <div key={`${item.orderItemId}-${index}`}>
              <Row
                left={`${item.quantity} x ${item.menuItemName}`}
                right={item.action}
              />
              {item.notes && <Text>{`  Note: ${item.notes}`}</Text>}
              {item.subMenuItems.map((subItem, subIndex) => (
                <Text
                  key={`${item.orderItemId}-sub-${subIndex}`}
                >{`  + ${subItem.subMenuItemName ?? "Add-on"} x ${
                  subItem.quantity ?? 1
                }`}</Text>
              ))}
            </div>
          ))}
          <Br />
          <Text align="center">Secret Cafe Kitchen</Text>
          <Cut />
        </Printer>,
      );

      await writer.write(data);
      toast.success("Kitchen ticket sent to the printer.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not print kitchen ticket.",
      );
    } finally {
      writer?.releaseLock();
      if (port) {
        await port.close().catch(() => undefined);
      }
      setIsPrinting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg flex flex-col max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PrinterIcon className="h-5 w-5 text-primary" />
            Kitchen ticket preview
          </DialogTitle>
          <DialogDescription>
            Review this order before sending it to the thermal printer.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto py-2 no-scrollbar">
          <div className="flex justify-center">
            <KitchenPrintPreview order={order} items={items} />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            onClick={printKitchenTicket}
            disabled={isPrinting || items.length === 0}
            className="gap-2"
          >
            <PrinterIcon className="h-4 w-4" />
            {isPrinting ? "Printing…" : "Print kitchen ticket"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default KitchenPrintDialog;
