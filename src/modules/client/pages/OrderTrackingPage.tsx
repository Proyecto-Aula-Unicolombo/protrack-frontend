import { OrderTracking } from "../components/OrderTracking";

export function OrderTrackingPage({ orderNumber = "" }: { orderNumber?: string }) {
    return <OrderTracking orderNumber={orderNumber} />;
}
