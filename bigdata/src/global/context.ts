import { createContext } from 'react'

export interface GlobalContextValue {
    isSubAppFlag: boolean
}

export const globalData: GlobalContextValue = {
    isSubAppFlag: Boolean(window.__POWERED_BY_WUJIE__)
}

export const GlobalContext = createContext<GlobalContextValue>(globalData)
