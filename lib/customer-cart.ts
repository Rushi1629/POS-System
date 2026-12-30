import { CartItem, getCartKey } from "@/types/cart-types";

type ApiExtra = {
  isCancelled?: boolean;
  subMenuItem?: {
    id?: string | number;
    subMenuItemId?: string | number;
    name?: string;
    price?: string | number;
  };
  unitPrice?: string | number;
  quantity?: number;
};

type ApiOrderItem = {
  isCancelled?: boolean;
  orderSubMenuItems?: ApiExtra[];
  menuItem?: {
    id?: string | number;
    menuItemId?: string | number;
    name?: string;
    price?: string | number;
    menuType?: string;
  };
  unitPrice?: string | number;
  quantity?: number;
  orderItemId?: string | number;
  notes?: string | null;
};

type ApiOrder = {
  orderId?: string | number;
  orderStatus?: string;
  items?: ApiOrderItem[];
};

const ACTIVE_ORDER_STATUSES = new Set([
  "PENDING",
  "PREPARING",
  "READY",
  "SERVED",
]);

export const mapOrdersToCart = (
  orders: ApiOrder | ApiOrder[],
): Record<string, CartItem> => {
  const cartItems: Record<string, CartItem> = {};
  const ordersArray = (Array.isArray(orders) ? orders : [orders])
    .filter(
      (order) =>
        !order.orderStatus ||
        ACTIVE_ORDER_STATUSES.has(order.orderStatus),
    )
    .slice()
    .sort(
      (a, b) =>
        Number(a.orderId ?? 0) - Number(b.orderId ?? 0),
    );

  ordersArray.forEach((order) => {
    order.items
      ?.filter((item) => !item.isCancelled)
      .forEach((item) => {
        const extras =
          item.orderSubMenuItems
            ?.filter((extra) => !extra.isCancelled)
            .map((extra) => ({
              id: String(
                extra.subMenuItem?.id ??
                  extra.subMenuItem?.subMenuItemId ??
                  "",
              ),
              name: extra.subMenuItem?.name ?? "",
              price: Number(
                extra.unitPrice && Number(extra.unitPrice) > 0
                  ? extra.unitPrice
                  : extra.subMenuItem?.price,
              ),
              quantity: extra.quantity ?? 1,
            })) || [];

        const menuItem = item.menuItem;
        const menuItemId = menuItem?.id ?? menuItem?.menuItemId;
        if (!menuItem || !menuItemId) return;

        const cartKey = getCartKey(String(menuItemId));

        cartItems[cartKey] = {
          id: String(menuItemId),
          name: menuItem.name ?? "",
          description: "",
          price: Number(item.unitPrice ?? menuItem.price ?? 0),
          quantity: item.quantity ?? 1,
          originalQuantity: item.quantity ?? 1,
          orderItemId:
            item.orderItemId === undefined
              ? undefined
              : String(item.orderItemId),
          extras,
          notes: item.notes || undefined,
          cartKey,
          menuType: menuItem.menuType as CartItem["menuType"],
          imageUrl: "",
        };
      });
  });

  return cartItems;
};

export const mergeActiveOrdersWithCart = (
  orders: ApiOrder | ApiOrder[],
  localCart: Record<string, CartItem>,
  currentCart: Record<string, CartItem>,
): Record<string, CartItem> => {
  const mergedCart = mapOrdersToCart(orders);
  const cartForMerge = { ...localCart };

  Object.values(currentCart).forEach((item) => {
    if (!item.orderItemId) return;

    const cartKey = item.cartKey ?? getCartKey(String(item.id));
    const orderFromApi = mergedCart[cartKey];
    const hasPendingChange =
      item.quantity !== (orderFromApi?.quantity ?? item.originalQuantity) ||
      item.isUpdated;

    if (
      hasPendingChange &&
      orderFromApi?.orderItemId === item.orderItemId
    ) {
      cartForMerge[cartKey] = item;
    }
  });

  Object.values(cartForMerge).forEach((item) => {
    const cartKey = item.cartKey ?? getCartKey(String(item.id));
    const orderFromApi = mergedCart[cartKey];
    const matchesExistingOrder =
      !!item.orderItemId &&
      orderFromApi?.orderItemId === item.orderItemId;
    const isNewItem = !item.orderItemId && !orderFromApi;
    const hasPendingChange = matchesExistingOrder
      ? item.quantity !== orderFromApi.quantity || item.isUpdated
      : isNewItem;

    if (hasPendingChange) {
      mergedCart[cartKey] = {
        ...orderFromApi,
        ...item,
        cartKey,
        originalQuantity: matchesExistingOrder
          ? orderFromApi?.quantity ??
            item.originalQuantity ??
            item.quantity
          : item.originalQuantity ?? item.quantity,
      };
    }
  });

  return mergedCart;
};
