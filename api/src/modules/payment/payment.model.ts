import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";

export type PaymentProvider = "SSLCOMMERZ_SANDBOX" | "COUNTER_CASH";

export type PaymentStatus =
  | "INITIATED"
  | "VALIDATED"
  | "PAID_COUNTER"
  | "GATEWAY_FAILED"
  | "GATEWAY_CANCELLED"
  | "VALIDATION_FAILED"
  | "CONFLICT_PAID_NEEDS_REFUND";

export interface ProviderValidation {
  valId: string;
  status: "VALID" | "VALIDATED" | "FAILED" | "INVALID_TRANSACTION";
  bankTranId?: string;
  cardType?: string;
  validatedAt: Date;
}

export interface Payment{
  _id: ObjectId;
  bookingId: ObjectId;
  provider: PaymentProvider;
  providerTransactionId: string; // e.g., SSLCommerz tran_id (unique)
  providerValidation?: ProviderValidation;
  status: PaymentStatus;
  amount: {
    amountMinor: number; // Integer minor units (e.g., paisa: 120000 = 1,200.00 BDT)
    currency: "BDT";
  };
  receivedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export const paymentCollection=db.collection<Payment>('payments')