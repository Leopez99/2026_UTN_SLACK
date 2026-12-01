import React from 'react'
import { Route, Routes } from 'react-router'
import HomeScreeen from './screens/HomeScreen/HomeScreeen'
import LoginScreen from './screens/LoginScreen/LoginScreen'
import RegisterScreen from './screens/RegisterScreen/RegisterScreen'
import VerifyEmailScreen from './screens/VerifyEmailScreen/VerifyEmailScreen'
import ForgotPasswordScreen from './screens/ForgotPasswordScreen/ForgotPasswordScreen'
import ResetPasswordScreen from './screens/ResetPasswordScreen/ResetPasswordScreen'
import AcceptInvitationScreen from './screens/AcceptInvitationScreen/AcceptInvitationScreen'
import WorkspaceScreen from './screens/WorkspaceScreen/WorkspaceScreen'
import SettingsScreen from './screens/SettingsScreen/SettingsScreen'
import AuthMiddleware from './Middlewares/AuthMiddleware'

const App = () => {
  return (
    <Routes>
      <Route element={<AuthMiddleware/>}>

        <Route 
          path='/' 
          element={<HomeScreeen/>}
        />
        <Route 
          path='/home' 
          element={<HomeScreeen/>}
        />
        <Route
          path='/workspace/:workspace_id'
          element={<WorkspaceScreen/>}
        />
        <Route
          path='/settings'
          element={<SettingsScreen/>}
        />

      </Route>
      <Route path='/login' element={<LoginScreen/>}/>
      <Route path='/register' element={<RegisterScreen/>} />
      <Route path='/verify-email' element={<VerifyEmailScreen/>} />
      <Route path='/forgot-password' element={<ForgotPasswordScreen/>} />
      <Route path='/reset-password' element={<ResetPasswordScreen/>} />
      <Route path='/accept-invitation' element={<AcceptInvitationScreen/>} />
    </Routes>
  )
}


export default App