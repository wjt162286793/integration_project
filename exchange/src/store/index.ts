// store构建方法
import { legacy_createStore, applyMiddleware, compose } from 'redux'
 
// 支持异步
import {thunk} from 'redux-thunk'
 
// 所有的reducers
import reducer from './reducers'
 
const composeEnhancers =
  (window as Window & {
    __REDUX_DEVTOOLS_EXTENSION_COMPOSE__?: typeof compose
  }).__REDUX_DEVTOOLS_EXTENSION_COMPOSE__ || compose

// 将这些方法和参数组合,形成一个全局的store,store也是redux的核心
export default legacy_createStore(reducer, composeEnhancers(applyMiddleware(thunk)))
