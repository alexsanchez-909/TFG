import { Check, MapPin, MessageCircle, Send, ShieldCheck, X } from 'lucide-react'

export function ChatView({ chat }) {
  return (
    <section className={`section-view chat-view ${chat.isAdmin ? '' : 'chat-view-user'}`} aria-label="Chat por zona">
      <section className="chat-main">
        <div className="section-heading">
          <div>
            <span className="eyebrow"><MessageCircle size={17} /> Comunicacion local</span>
            <h2>Chat del barrio</h2>
          </div>
          <span className={`connection ${chat.socketConnected ? 'online' : ''}`}>
            {chat.socketConnected ? 'online' : 'offline'}
          </span>
        </div>

        <div className="room-selectors wide">
          <label>
            <span>Municipio</span>
            <select
              value={chat.selectedMunicipalityId}
              onChange={(event) => chat.handleMunicipalityChange(event.target.value)}
            >
              {chat.availableMunicipalities.map((room) => (
                <option key={room.municipalityId} value={room.municipalityId}>
                  {room.municipality}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>{chat.zoneSelectorLabels.district}</span>
            <select
              value={chat.selectedDistrictId}
              onChange={(event) => chat.handleDistrictChange(event.target.value)}
              disabled={chat.availableDistricts.length <= 1}
            >
              {chat.availableDistricts.map((room) => (
                <option key={room.districtId} value={room.districtId}>{room.district}</option>
              ))}
            </select>
          </label>
          <label>
            <span>{chat.zoneSelectorLabels.room}</span>
            <select
              value={chat.selectedRoomId}
              onChange={(event) => chat.handleRoomChange(event.target.value)}
              disabled={chat.availableNeighborhoods.length <= 1}
            >
              {chat.availableNeighborhoods.map((room) => (
                <option key={room.roomId} value={room.roomId}>{room.neighborhood}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="zone-summary">
          <div>
            <span className="eyebrow"><MapPin size={16} /> Zona activa</span>
            <strong>
              {chat.activeRoom?.roomType === 'municipality'
                ? `${chat.activeRoom.municipality} / Canal municipal`
                : chat.activeRoom
                  ? `${chat.activeRoom.municipality} / ${chat.activeRoom.district} / ${chat.activeRoom.neighborhood}`
                  : 'Comunidad de Madrid'}
            </strong>
            <small>
              {chat.activeRoom
                ? `${chat.activeRoom.statisticalZone || chat.activeRoom.community} / ${chat.activeRoom.community}`
                : 'Selecciona municipio y zona'}
            </small>
          </div>
          <div className="zone-stats">
            <span><strong>{chat.zoneCoverage.municipalities}</strong> municipios</span>
            <span><strong>{chat.zoneCoverage.districts}</strong> distritos Madrid</span>
            <span><strong>{chat.zoneCoverage.rooms}</strong> salas</span>
          </div>
        </div>

        <div className="messages chat-room">
          {chat.messages.map((message) => (
            <article key={message.id} className="message">
              <header>
                <strong>{message.user}</strong>
                <time>{new Date(message.createdAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</time>
              </header>
              <p>{message.text}</p>
            </article>
          ))}
          {chat.messages.length === 0 && <p className="empty-state">No hay mensajes en esta sala.</p>}
        </div>

        {chat.moderationNotice && (
          <div className={`moderation-notice ${chat.moderationNotice.status}`}>
            <ShieldCheck size={17} />
            <span>
              {chat.moderationNotice.message}
              {chat.moderationNotice.reasons?.length
                ? `: ${chat.moderationNotice.reasons.join(', ')}`
                : ''}
            </span>
          </div>
        )}

        <form className="chat-form" onSubmit={chat.sendMessage}>
          <input
            value={chat.chatText}
            onChange={(event) => chat.setChatText(event.target.value)}
            placeholder={chat.activeRoom ? `Mensaje en ${chat.activeRoom.municipality}` : 'Mensaje'}
            maxLength={420}
          />
          <button type="submit" className="icon-button send" title="Enviar">
            <Send size={18} />
          </button>
        </form>
      </section>

      {chat.isAdmin && (
        <aside className="moderation-panel standalone">
          <div className="panel-heading small">
            <ShieldCheck size={18} />
            <h3>Moderacion</h3>
            <span>{chat.moderationQueue.length}</span>
          </div>
          <p className="panel-copy">Los mensajes dudosos se quedan aqui hasta que alguien los apruebe o rechace.</p>
          {chat.moderationQueue.slice(0, 5).map((item) => (
            <article key={item.id} className="queue-item">
              <strong>{item.user}</strong>
              <small>{item.roomName}</small>
              <p>{item.text}</p>
              <div>
                <button type="button" onClick={() => chat.reviewMessage(item.id, 'approve')}>
                  <Check size={15} /> Aprobar
                </button>
                <button type="button" onClick={() => chat.reviewMessage(item.id, 'reject')}>
                  <X size={15} /> Rechazar
                </button>
              </div>
            </article>
          ))}
          {chat.moderationQueue.length === 0 && <p className="empty-state">Cola limpia.</p>}
        </aside>
      )}
    </section>
  )
}
