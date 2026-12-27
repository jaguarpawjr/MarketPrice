import type { NewPriceReport, PriceReport } from '../domain/types'

/**
 * The single seam between UI and data. Replace the mock with an HTTP
 * implementation of this interface and no component needs to change.
 */
export interface PriceReportRepository {
  listReports(): Promise<PriceReport[]>
  submitReport(input: NewPriceReport): Promise<PriceReport>
}
