import { createApp } from './app'

const port = Number(process.env.PORT ?? 4173)
/** Only this computer can connect unless HOST is set. There are no accounts yet, so think before opening it up. */
const host = process.env.HOST ?? 'localhost'

createApp({ database: process.env.MARKETPRICE_DB ?? 'data/marketprice.db', site: 'dist' }).listen(port, host, () => {
  console.log(`MarketPrice is running at http://${host}:${port}`)
})
