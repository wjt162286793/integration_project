import { applyMiddleware, legacy_createStore } from 'redux'
import { thunk } from 'redux-thunk'
import { composeWithDevTools } from '@redux-devtools/extension'
import reducer from './reducers'

const enhancer = composeWithDevTools(applyMiddleware(thunk))
const store = legacy_createStore(reducer, enhancer)

export type RootState = ReturnType<typeof reducer>
export type AppDispatch = typeof store.dispatch

export default store
