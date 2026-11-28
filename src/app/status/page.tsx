import LoadingSkeleton from "@/components/loading-skeleton";
import { Suspense } from "react"; import PilotStatus from "@/components/pilot/status"; export const metadata = { referrer: "no-referrer" as const }; export default function Page(){return <Suspense fallback={<LoadingSkeleton kind="booking" label="Loading your booking" />}><PilotStatus/></Suspense>}
