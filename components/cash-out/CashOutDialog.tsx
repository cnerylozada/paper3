"use client";

import { Landmark } from "lucide-react";
import { AppButton } from "@/components/commons/AppButton";
import { StatusAlert } from "@/components/commons/StatusAlert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CashOutForm } from "./CashOutForm";

// A button that opens the cash out to soles in a modal
export const CashOutDialog = ({ userId }: { userId: string }) => (
  <Dialog>
    <DialogTrigger render={<AppButton outline icon={Landmark} />}>
      Cash out to soles
    </DialogTrigger>
    <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Cash out to soles</DialogTitle>
        <DialogDescription>
          Send the USDC you withdrew from your collections to a Peruvian bank
          account, in soles (PEN). Pollar converts it and you only sign in your
          wallet.
        </DialogDescription>
      </DialogHeader>
      <StatusAlert variant="warning" title="Only for Peru 🇵🇪">
        For now we cash out to bank accounts in Peru only, in soles (PEN). Other
        countries are not available yet.
      </StatusAlert>
      <CashOutForm userId={userId} />
    </DialogContent>
  </Dialog>
);
