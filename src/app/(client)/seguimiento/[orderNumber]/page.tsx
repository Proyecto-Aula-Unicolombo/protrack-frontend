import { OrderTrackingPage } from "@/modules/client/pages/OrderTrackingPage";

export default async function TrackingRoute({
    params,
}: {
    params: Promise<{ orderNumber: string }>;
}) {
    const { orderNumber } = await params;
    return <OrderTrackingPage orderNumber={decodeURIComponent(orderNumber)} />;
}
