import { apiBase } from '../../../shared/api-runtime'
import { sealCredentials } from '../../../shared/credentials'
import request from '@/utils/request'


const login = '/auth/login'
const register = '/auth/register'
const getInfo = '/auth/userInfo'
const createBuy = '/exchange/pay/createBuy'
const buyInfo = '/exchange/pay/buyInfo'
const order = '/exchange/pay/order'
const cancelOrder = '/exchange/pay/cancelOrder'
const history = '/exchange/pay/history'
const payhd = '/exchange/pay/payhd'
const otcMerchants = '/exchange/pay/merchants'
const otcOrder = '/exchange/pay/otcOrder'
const marketOverview = '/exchange/market/overview'
const marketSymbols = '/exchange/market/symbols'
const marketKline = '/exchange/market/kline'
const marketTicker = '/exchange/market/ticker'
const marketRates = '/exchange/market/rates'
const orderBook = '/exchange/account/orderbook'
const assets = '/exchange/account/assets'
const assetOperation = '/exchange/account/assets/operation'
const assetLedger = '/exchange/account/ledger'
const spotOrders = '/exchange/account/orders'


export const loginApi = async (data: { account: string; password: string }) => {
    return request<UserInfo>({
        url: login,
        method: 'post',
        data: await sealCredentials(apiBase('exchange'), '/auth/login', { ...data, appName: 'exchange' })
    })
}

export const registerApi = async (data: { account: string; password: string; displayName?: string }) => {
    return request<UserInfo>({
        url: register,
        method: 'post',
        data: await sealCredentials(apiBase('exchange'), '/auth/register', data)
    })
}

export const initializeDefaultAssetsApi = () =>
    request({ url: '/bigdata/assets/initialize-defaults', method: 'post' })

export const getInfoApi = (params?: Record<string, unknown>) => {
    return request<UserInfo>({
        url: getInfo,
        method: 'get',
        params
    })
}

export const logoutApi = () => request({ url: '/auth/logout', method: 'post' })

export const createBuyApi = (data: Record<string, unknown>) => {
    return request({
        url: createBuy,
        method: 'post',
        data
    })
}

export interface PaymentOrder {
    id: string
    status: 'created' | 'pending' | 'cancel' | 'success'
    pay_type: 'buy' | 'sell'
    pay_from?: string
    create_time: string
    to_value: number
    get_value: number
    to_type: string
    get_type: string
}
export const buyInfoApi = (params: Record<string, unknown>) => {
    return request<PaymentOrder>({
        url: buyInfo,
        method: 'get',
        params
    })
}

export const orderApi = (data: Record<string, unknown>) => {
    return request({
        url: order,
        method: 'post',
        data
    })
}

export const cancelOrderApi = (params: Record<string, unknown>) => {
    return request<PaymentOrder>({
        url: cancelOrder,
        method: 'post',
        params
    })
}

export const historyApi = <T = PaymentOrder>(params?: Record<string, string>) => {
    return request<T[]>({
        url: history,
        method: 'get',
        params
    })
}

export const payhdApi = (data: Record<string, unknown>) => {
    return request({
        url: payhd,
        method: 'post',
        data
    })
}
export const otcMerchantsApi = (params?: Record<string, unknown>) => request<Merchant[]>({ url: otcMerchants, method: 'get', params })
export const createOtcOrderApi = (data: Record<string, unknown>) => request({ url: otcOrder, method: 'post', data })

export const marketOverviewApi = () => request<Market[]>({ url: marketOverview, method: 'get' })
export const marketSymbolsApi = () => request({ url: marketSymbols, method: 'get' })
export const marketKlineApi = (params: Record<string, unknown>) => request<Candle[]>({ url: marketKline, method: 'get', params })
export const marketTickerApi = (params: Record<string, unknown>) => request<Ticker>({ url: marketTicker, method: 'get', params })
export const marketRatesApi = () => request<Rate[]>({ url: marketRates, method: 'get' })
export const orderBookApi = (params: Record<string, unknown>) => request<Book>({ url: orderBook, method: 'get', params })
export const assetsApi = () => request<Balance[]>({ url: assets, method: 'get' })
export const assetOperationApi = (data: Record<string, unknown>) => request({ url: assetOperation, method: 'post', data })
export const assetLedgerApi = () => request<Ledger[]>({ url: assetLedger, method: 'get' })
export const spotOrdersApi = (params?: Record<string, unknown>) => request<Order[]>({ url: spotOrders, method: 'get', params })
export const createSpotOrderApi = (data: Record<string, unknown>) => request({ url: spotOrders, method: 'post', data })
export const cancelSpotOrderApi = (id: string) => request({ url: `${spotOrders}/${id}/cancel`, method: 'post' })

interface UserInfo {
  user_id: string
  account: string
  displayName: string
  token: string
  appRuleList: string[]
}

export type Market = { symbol: string; price: number; changePct: number; volume: number; marketValue: number | null; updatedAt: number }
export type Ticker = { change: number; open: number; close: number; high: number; low: number; volume: number; changePct: number }
export type Merchant = {
  id: string; name: string; unitPrice: number; availableAmount: string; minLimit: number; maxLimit: number
  orderCount: number; completionRate: number; responseTime: string; paymentMethod: string
}
type Candle = Omit<Ticker, 'changePct'> & { time: import('lightweight-charts').UTCTimestamp }
type Balance = { asset: string; price: number; change: number; locked: number; available: number; fundingAvailable: number }
type Ledger = { id: number; action: string; asset: string; amount: number; note: string; createdAt: string }
type Rate = { from: string; to: string; rate: number }
type BookRow = { price: number; amount: number }
type Book = { midPrice: number; asks: BookRow[]; bids: BookRow[] }
type Order = { id: string; side: 'buy' | 'sell'; price: number; amount: number; status: string; source?: string }
