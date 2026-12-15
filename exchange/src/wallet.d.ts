interface Window {
  __WUJIE_RAW_WINDOW__?: Window
  ethereum?: import('ethers').Eip1193Provider & {
    on(event: 'accountsChanged', fn: (addresses: string[]) => void): void
    removeListener(event: 'accountsChanged', fn: (addresses: string[]) => void): void
  }
}
