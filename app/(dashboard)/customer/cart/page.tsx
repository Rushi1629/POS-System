"use client";

import OrderSummary from "@/components/OrderSummary";
import CartItemCard from "@/components/CartItemCard";

import { useSelector, useDispatch, useStore } from "react-redux";
import { RootState } from "@/store/store";
import {
  addItemAction,
  removeItemAction,
} from "@/store/cart/cartSlice";
import { useMemo, useState, useCallback, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useFetchTableByTokenCustomer } from "@/client/hooks/useCustomer";
import { useCreateOrder, useFetchActiveOrders } from "@/client/hooks/useOrder";
import { clearCartDB, loadCartFromDB, saveCartToDB } from "@/lib/db";
import { setCartAction, updateItemNoteAction } from "@/store/cart/cartSlice";
import ApiLoader from "@/components/ApiLoader";
import { mergeActiveOrdersWithCart } from "@/lib/customer-cart";
import { toast } from "sonner";

const CartView = () => {
  const dispatch = useDispatch();
  const store = useStore<RootState>();
  const searchParams = useSearchParams();
  const tableToken = searchParams?.get("tableToken");

  const [hasMounted, setHasMounted] = useState(false);
  const [loadedCartToken, setLoadedCartToken] = useState<string | null>(null);
  const isCartLoaded = !tableToken || loadedCartToken === tableToken;

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const {
    data: tableData,
    isFetched: isTableFetched,
    isError: isTableError,
  } = useFetchTableByTokenCustomer(tableToken);
  const {
    data: ActiveOrders,
    refetch: refetchActiveOrders,
    isFetched: areOrdersFetched,
    isError: areOrdersInError,
  } = useFetchActiveOrders({
    enabled: !!tableToken && !!tableData?.id,
    tableToken,
    tableId: tableData?.id,
  });

  const tableId = tableData?.id;

  useEffect(() => {
    if (!hasMounted || !tableToken) return;
    if (!isTableFetched || !areOrdersFetched) return;
    let mounted = true;

    const loadCart = async () => {
      const localCart = await loadCartFromDB(tableToken ?? undefined);
      if (!mounted) return;

      const canUseOrders =
        !!tableId && !isTableError && !areOrdersInError && !!ActiveOrders;
      const ordersForTable = canUseOrders
        ? ActiveOrders.filter(
            (order) => String(order.tableId) === String(tableId),
          )
        : [];
      const mergedCart = canUseOrders
        ? mergeActiveOrdersWithCart(
            ordersForTable,
            localCart,
            store.getState().cart.items,
          )
        : { ...localCart };

      dispatch(setCartAction(mergedCart));
      setLoadedCartToken(tableToken);
    };

    loadCart();
    return () => {
      mounted = false;
    };
  }, [
    ActiveOrders,
    areOrdersFetched,
    areOrdersInError,
    dispatch,
    hasMounted,
    isTableError,
    isTableFetched,
    store,
    tableId,
    tableToken,
  ]);

  const cart = useSelector((state: RootState) => state.cart?.items ?? {});

  const items = useMemo(() => {
    return Object.values(cart);
  }, [cart]);

  const [orderError, setOrderError] = useState("");
  const [orderSuccess, setOrderSuccess] = useState("");
  const [orderNotes, setOrderNotes] = useState("");

  const { mutateAsync: placeOrder, isPending: isPlacingOrder } =
    useCreateOrder();

  const handlePlaceOrder = useCallback(async () => {
    if (!tableId) {
      setOrderError(
        "Unable to place order. Please open the cart from a table QR or refresh the page.",
      );
      setOrderSuccess("");
      return;
    }

    setOrderError("");
    try {
      const orderItemsPayload = items
        .filter((item) => {
          const isExisting = item.orderItemId !== undefined && item.orderItemId !== null;
          const qtyChanged =
            typeof item.originalQuantity === "number" &&
            item.quantity !== item.originalQuantity;

          if (!isExisting) return item.quantity > 0;

          return item.quantity === 0 || qtyChanged || !!item.isUpdated;
        })
        .map((item) => {
          const isExisting =
            item.orderItemId !== undefined && item.orderItemId !== null;
          const isCancelled = isExisting && item.quantity === 0;

          return {
            menuItemId: item.id,
            quantity: isCancelled ? item.originalQuantity || 1 : item.quantity,
            ...(isExisting &&
            ((typeof item.originalQuantity === "number" &&
              item.quantity !== item.originalQuantity) ||
              isCancelled ||
              !!item.isUpdated)
              ? { orderItemId: item.orderItemId }
              : {}),
            ...(isCancelled && { isCancelled: true }),
            notes: item.notes || undefined,
            orderSubMenuItems: isCancelled
              ? []
              : (item.extras ?? []).map((e) => ({
                  subMenuItemId: e.id,
                  quantity: e.quantity || 1,
                })),
          };
        });

      if (orderItemsPayload.length === 0) {
        setOrderError("There are no order changes to submit.");
        return;
      }

      await placeOrder({
        tableId,
        notes: orderNotes || undefined,
        orderItems: orderItemsPayload,
      });

      await clearCartDB(tableToken ?? undefined);
      await refetchActiveOrders();
      toast.success("Order placed successfully.");
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to place order. Please try again.");
      setOrderSuccess("");
    }
  }, [items, placeOrder, tableId, orderNotes, tableToken, refetchActiveOrders]);

  const { subtotal, totalQty } = useMemo(() => {
    
    return items.reduce(
      (acc, item) => {
        if (item.quantity <= 0) return acc;

        const extrasPerItem =
          (item.extras?.reduce((sum, e) => sum + e.price * e.quantity, 0) ||
            0) / item.quantity;

        const itemTotal = (item.price + extrasPerItem) * item.quantity;

        acc.subtotal += itemTotal;
        acc.totalQty += item.quantity;

        return acc;
      },
      { subtotal: 0, totalQty: 0 },
    );
  }, [items]);

  useEffect(() => {
    if (!hasMounted || !isCartLoaded || !tableToken) return;
    saveCartToDB(cart, tableToken ?? undefined);
  }, [cart, tableToken, hasMounted, isCartLoaded]);

  if (!hasMounted || (tableToken && !isCartLoaded)) {
    return <ApiLoader message="Loading your Cart items..." />;
  }

  if (isPlacingOrder) {
    return <ApiLoader message="Placing your order..." />;
  }

  const hasChangesToSubmit = items.some((item) => {
    const isExisting = item.orderItemId !== undefined && item.orderItemId !== null;
    if (!isExisting) return item.quantity > 0;

    return (
      item.quantity === 0 ||
      item.quantity !== (item.originalQuantity ?? item.quantity) ||
      !!item.isUpdated
    );
  });

  return (
    <div className="flex flex-col xl:flex-row gap-8 pt-6 lg:pt-8">
      <div className="flex-1 space-y-4">
        {items.map((item) => (
          <CartItemCard
            key={item.cartKey}
            item={item}
            onIncrement={() =>
              dispatch(
                addItemAction({
                  ...item,
                  quantity: 1,
                }),
              )
            }
            onDecrement={() => dispatch(removeItemAction(item.cartKey))}
            onRemove={() => dispatch(removeItemAction(item.cartKey))}
            onNoteChange={(notes) =>
              dispatch(updateItemNoteAction({ cartKey: item.cartKey, notes }))
            }
          />
        ))}

        {items.length === 0 && (
          <div className="text-center py-20 text-muted-foreground">
            <p className="text-lg">Your cart is empty</p>
          </div>
        )}
      </div>

      <div className="w-full xl:w-80 shrink-0">
        <OrderSummary
          itemCount={totalQty}
          subtotal={subtotal}
          orderNotes={orderNotes}
          onOrderNotesChange={setOrderNotes}
          isPlacingOrder={isPlacingOrder}
          canPlaceOrder={hasChangesToSubmit}
          onPlaceOrder={handlePlaceOrder}
        />
        {orderError ? (
          <p className="mt-4 text-sm text-destructive">{orderError}</p>
        ) : null}
        {orderSuccess ? (
          <p className="mt-4 text-sm text-success">{orderSuccess}</p>
        ) : null}
      </div>
    </div>
  );
};

export default CartView;
