// The ERM sign-in: { token, user: { employeeId, name, email, designation }, isManager }.
import { portal } from './portal.js'

const erm = portal('erm', ['mcrm-on-duty'])
export const ermSession = erm.get, useErmSession = erm.use, ermEndedBy = erm.endedBy, ermLogout = erm.end, refreshErm = erm.refresh, ermPortal = erm
export const ermLogin = (userId, password, remember) => erm.login({ userId, password }, remember)
