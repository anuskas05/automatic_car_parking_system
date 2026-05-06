import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";

export default function AdminWebhook() {
  return (
    <>
      <PageHeader title="ESP32 webhook" description="Endpoint for live sensor updates from your hardware fleet." />
      <div className="px-6 py-8 md:px-10">
        <Card className="p-6">
          <p className="text-sm text-muted-foreground">
            Webhook configuration is provisioned during firmware setup. The receiving endpoint and key
            management UI will be built in a follow-up phase together with the simulator toggle.
          </p>
        </Card>
      </div>
    </>
  );
}