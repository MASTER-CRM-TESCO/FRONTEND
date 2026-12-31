// The ERM sign-in: { token, user: { employeeId, name, email, designation }, isManager }.
// The ERM keeps its own login for everyone. A Managing Director types it too: signing in to Master CRM
// does not open the ERM for them.
import { portal } from './portal.js'

const erm = portal('erm', ['mcrm-on-duty'])
export const ermSession = erm.get, useErmSession = erm.use, ermEndedBy = erm.endedBy, ermLogout = erm.end, refreshErm = erm.refresh
export const ermLogin = (userId, password, remember) => erm.login({ userId, password }, remember)
