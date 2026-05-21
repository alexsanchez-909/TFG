import { useState } from 'react'
import { AppHeader } from './components/AppHeader'
import { AuthView } from './components/auth/AuthView'
import { ChatView } from './components/chat/ChatView'
import { ParkingView } from './components/parking/ParkingView'
import { ProfileView } from './components/profile/ProfileView'
import { useChat } from './hooks/useChat'
import { useLocalUser } from './hooks/useLocalUser'
import { useParking } from './hooks/useParking'
import { useTheme } from './hooks/useTheme'
import parkKingLogo from './assets/parKing_logo.png'
import './App.scss'

function App() {
  const [activeSection, setActiveSection] = useState('parking')
  const user = useLocalUser()
  const parking = useParking(user.userSettings, user.authToken, user.authUser?.id)
  const chat = useChat(user.conductorId, user.authToken, user.isAdmin)
  const theme = useTheme()

  if (!user.isAuthenticated) {
    return (
      <div className="app-shell">
        <AuthView user={user} />
      </div>
    )
  }

  return (
    <div className="app-shell">
      <AppHeader
        activeSection={activeSection}
        isLocating={parking.isLocating}
        locationAction={parking.locationAction}
        logo={parkKingLogo}
        onChangeSection={setActiveSection}
        onSaveCurrentPosition={parking.saveCurrentPosition}
      />

      <main className={`workspace ${activeSection}-workspace`}>
        {activeSection === 'parking' && <ParkingView parking={parking} />}

        {activeSection === 'chat' && <ChatView chat={chat} />}

        {activeSection === 'profile' && (
          <ProfileView
            authUser={user.authUser}
            messagesCount={chat.messages.length}
            moderationQueueCount={chat.moderationQueue.length}
            onChangeSection={setActiveSection}
            onClearSavedParking={parking.clearSavedParking}
            onLogout={user.logout}
            parkingCount={parking.parkings.length}
            savedParking={parking.savedParking}
            saveUserCar={user.saveUserCar}
            theme={theme.theme}
            onToggleTheme={theme.toggleTheme}
            updateUserCar={user.updateUserCar}
            updateUserSetting={user.updateUserSetting}
            userCar={user.userCar}
            userSettings={user.userSettings}
          />
        )}
      </main>
    </div>
  )
}

export default App
