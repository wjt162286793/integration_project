import type { UnknownAction } from 'redux'

interface UserInfo {
    name: string
    token: string
    user_id: string
}

const userInfo = {
    name:'',
    token:'',
    user_id:''
}

const userInfoHandler = (state: UserInfo = userInfo, action: UnknownAction): UserInfo => {
    if (action.type === 'setUserInfo' && typeof action.data === 'object' && action.data !== null) {
        return { ...state, ...action.data as Partial<UserInfo> }
    }

    return state
}

export default userInfoHandler
