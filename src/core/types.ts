export interface TLV {
  tag: string;
  name: string;
  length: number;
  value: string;
  children?: TLV[];
}

export interface MerchantAccountInfo {
  tag: string;
  globallyUniqueId: string;
  merchantId?: string;
  merchantCriteria?: string;
  fields: TLV[];
}

export interface QRISData {
  version: string;
  method: "static" | "dynamic";
  merchantAccountInfo: MerchantAccountInfo[];
  merchantCategoryCode: string;
  currency: string;
  amount?: string;
  tipIndicator?: "prompt" | "fixed" | "percentage";
  tipFixed?: string;
  tipPercentage?: string;
  countryCode: string;
  merchantName: string;
  merchantCity: string;
  postalCode: string;
  nmid?: string;
  terminalLabel?: string;
  issuerNns?: string;
  acquirer?: string;
  additionalData?: TLV[];
  crc: string;
  raw: TLV[];
}

export type FeeType = "none" | "fixed" | "percentage";

export interface ConvertOptions {
  amount: number;
  merchantName?: string;
  fee?: {
    type: "fixed" | "percentage";
    value: number;
  };
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export interface SavedQRIS {
  id: string;
  label: string;
  qrisString: string;
  merchantName: string;
  merchantCity: string;
  nmid?: string;
  defaultMerchantName?: string;
  defaultFeeType: FeeType;
  defaultFeeValue: string;
  createdAt: number;
  updatedAt: number;
}

