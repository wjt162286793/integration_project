import { Navigate, Outlet, useLocation } from 'react-router-dom'

export default function FastTrade() {
  const { pathname, search } = useLocation()
  return pathname === '/home/buyCoin/fast'
    ? <Navigate to={'/home/buyCoin/fast/portal' + search} replace />
    : <Outlet />
}
