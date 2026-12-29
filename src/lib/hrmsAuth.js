// The HRMS sign-in: { token, user: { name, email, role } }.
import { portal } from './portal.js'

const hrms = portal('hrms')
export const hrmsSession = hrms.get, useHrmsSession = hrms.use, hrmsEndedBy = hrms.endedBy, hrmsLogout = hrms.end, refreshHrms = hrms.refresh, hrmsPortal = hrms
export const hrmsLogin = (email, password) => hrms.login({ email, password }, true)
