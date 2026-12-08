declare module "sslcommerz-lts" {
  interface SSLCommerzInitResponse {
    status?: string
    GatewayPageURL?: string
    failedreason?: string
    [key: string]: unknown
  }

  interface SSLCommerzValidationResponse {
    status?: string
    tran_id?: string
    val_id?: string
    amount?: string | number
    currency?: string
    bank_tran_id?: string
    card_type?: string
    [key: string]: unknown
  }

  export default class SSLCommerzPayment {
    constructor(
      storeId: string | undefined,
      storePasswd: string | undefined,
      isLive?: boolean
    )
    init(data: Record<string, unknown>): Promise<SSLCommerzInitResponse>
    validate(data: { val_id: string }): Promise<SSLCommerzValidationResponse>
  }
}
