import { StellarWalletsKit, KitEventType, Networks, parseError } from '@creit.tech/stellar-wallets-kit'
import { AlbedoModule } from '@creit.tech/stellar-wallets-kit/modules/albedo'
import { FreighterModule } from '@creit.tech/stellar-wallets-kit/modules/freighter'
import { HanaModule } from '@creit.tech/stellar-wallets-kit/modules/hana'
import { LobstrModule } from '@creit.tech/stellar-wallets-kit/modules/lobstr'
import { RabetModule } from '@creit.tech/stellar-wallets-kit/modules/rabet'
import { xBullModule } from '@creit.tech/stellar-wallets-kit/modules/xbull'

StellarWalletsKit.init({
  modules: [
    new FreighterModule(),
    new xBullModule(),
    new AlbedoModule(),
    new RabetModule(),
    new LobstrModule(),
    new HanaModule(),
  ],
  network: Networks.TESTNET,
})

export { StellarWalletsKit, KitEventType, parseError }
