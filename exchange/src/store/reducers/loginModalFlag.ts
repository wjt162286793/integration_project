import type { UnknownAction } from 'redux'

const loginModalFlag = false
const loginModalFlagHandler = (state: boolean = loginModalFlag, action: UnknownAction): boolean => {
    if (action.type === 'setLoginModalFlag' && typeof action.data === 'boolean') {
        return action.data
    }

    return state
}

export default loginModalFlagHandler
