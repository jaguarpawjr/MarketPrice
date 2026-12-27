import type { MarketLocation, NewPriceReport, PriceReport } from '../domain/types'

/** The single seam between UI and data. */
export interface PriceReportRepository {
  listReports(): Promise<PriceReport[]>
  listLocations(): Promise<MarketLocation[]>
  submitReport(input: NewPriceReport): Promise<PriceReport>
}
