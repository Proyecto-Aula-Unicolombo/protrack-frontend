"use client";

import { useParams } from "next/navigation";
import { DriverOrderDetail } from "../components/DriverOrderDetail";

export function DriverOrderDetailPage() {
    const params = useParams();
    const orderId = Number(params.orderId);
    return <DriverOrderDetail orderId={Number.isNaN(orderId) ? 0 : orderId} />;
}
