import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { API_URL, SOCKET_URL } from '../constants/app'
import { uniqueBy } from '../utils/collections'

export function useChat(conductorId, authToken, isAdmin) {
  const [rooms, setRooms] = useState([])
  const [selectedMunicipalityId, setSelectedMunicipalityId] = useState('')
  const [selectedDistrictId, setSelectedDistrictId] = useState('')
  const [selectedRoomId, setSelectedRoomId] = useState('')
  const [messages, setMessages] = useState([])
  const [chatText, setChatText] = useState('')
  const [socketConnected, setSocketConnected] = useState(false)
  const [moderationNotice, setModerationNotice] = useState(null)
  const [moderationQueue, setModerationQueue] = useState([])
  const socketRef = useRef(null)

  const activeRoom = useMemo(
    () => rooms.find((room) => room.roomId === selectedRoomId),
    [rooms, selectedRoomId],
  )

  const availableMunicipalities = useMemo(
    () => uniqueBy(rooms, 'municipalityId').sort((a, b) => {
      if (a.municipalityId === 'madrid') {
        return -1
      }

      if (b.municipalityId === 'madrid') {
        return 1
      }

      return a.municipality.localeCompare(b.municipality, 'es')
    }),
    [rooms],
  )

  const isMadridCity = selectedMunicipalityId === 'madrid'
  const zoneSelectorLabels = isMadridCity
    ? { district: 'Distrito', room: 'Barrio' }
    : { district: 'Zona', room: 'Canal' }

  const availableDistricts = useMemo(
    () =>
      uniqueBy(
        rooms.filter((room) => room.municipalityId === selectedMunicipalityId),
        'districtId',
      ),
    [rooms, selectedMunicipalityId],
  )

  const availableNeighborhoods = useMemo(
    () =>
      rooms.filter(
        (room) =>
          room.municipalityId === selectedMunicipalityId &&
          room.districtId === selectedDistrictId,
      ),
    [rooms, selectedDistrictId, selectedMunicipalityId],
  )

  const zoneCoverage = useMemo(
    () => ({
      municipalities: uniqueBy(rooms, 'municipalityId').length,
      districts: uniqueBy(rooms.filter((room) => room.municipalityId === 'madrid'), 'districtId')
        .length,
      rooms: rooms.length,
    }),
    [rooms],
  )

  const loadModerationQueue = useCallback(async () => {
    if (!isAdmin || !authToken) {
      setModerationQueue([])
      return
    }

    try {
      const response = await fetch(`${API_URL}/api/moderation/queue`, {
        headers: { Authorization: `Bearer ${authToken}` },
      })
      const data = await response.json()
      setModerationQueue(data.items || [])
    } catch {
      setModerationQueue([])
    }
  }, [authToken, isAdmin])

  const selectRoomChain = useCallback((room) => {
    if (!room) {
      return
    }

    setSelectedMunicipalityId(room.municipalityId)
    setSelectedDistrictId(room.districtId)
    setSelectedRoomId(room.roomId)
  }, [])

  useEffect(() => {
    fetch(`${API_URL}/api/rooms`)
      .then((response) => response.json())
      .then((data) => {
        setRooms(data.rooms || [])
        const madridRoom =
          data.rooms?.find(
            (room) => room.municipalityId === 'madrid' && room.neighborhoodId === 'sol',
          ) || data.rooms?.[0]
        selectRoomChain(madridRoom)
      })
      .catch(() => {
        setRooms([])
      })
  }, [selectRoomChain])

  useEffect(() => {
    if (!authToken) {
      return undefined
    }

    const socket = io(SOCKET_URL || undefined, {
      auth: { token: authToken },
      transports: ['websocket', 'polling'],
    })
    socketRef.current = socket

    socket.on('connect', () => setSocketConnected(true))
    socket.on('disconnect', () => setSocketConnected(false))
    socket.on('connect_error', () => setSocketConnected(false))
    socket.on('moderation_queue_updated', loadModerationQueue)

    return () => {
      socket.off('connect_error')
      socket.off('moderation_queue_updated', loadModerationQueue)
      socket.disconnect()
      socketRef.current = null
    }
  }, [authToken, loadModerationQueue])

  useEffect(() => {
    if (!isAdmin) {
      return undefined
    }

    const timer = window.setTimeout(() => {
      loadModerationQueue()
    }, 0)

    return () => window.clearTimeout(timer)
  }, [isAdmin, loadModerationQueue])

  useEffect(() => {
    if (!activeRoom) {
      return undefined
    }

    let cancelled = false
    const socket = socketRef.current
    const roomId = activeRoom.roomId

    fetch(`${API_URL}/api/chat/${roomId}/messages`)
      .then((response) => response.json())
      .then((data) => {
        if (!cancelled) {
          setMessages(data.messages || [])
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMessages([])
        }
      })

    const handleMessage = (message) => {
      if (message.roomId !== roomId) {
        return
      }

      setMessages((current) =>
        current.some((candidate) => candidate.id === message.id) ? current : [...current, message],
      )
    }

    const handleNotice = (notice) => {
      setModerationNotice(notice)
      if (isAdmin) {
        loadModerationQueue()
      }
    }

    if (socket) {
      socket.emit('join_room', { roomId })
      socket.on('chat_message', handleMessage)
      socket.on('moderation_notice', handleNotice)
    }

    return () => {
      cancelled = true
      if (socket) {
        socket.emit('leave_room', { roomId })
        socket.off('chat_message', handleMessage)
        socket.off('moderation_notice', handleNotice)
      }
    }
  }, [activeRoom, isAdmin, loadModerationQueue])

  function handleMunicipalityChange(municipalityId) {
    const firstRoom = rooms.find((room) => room.municipalityId === municipalityId)
    selectRoomChain(firstRoom)
  }

  function handleDistrictChange(districtId) {
    const firstRoom = rooms.find(
      (room) => room.municipalityId === selectedMunicipalityId && room.districtId === districtId,
    )
    selectRoomChain(firstRoom)
  }

  function handleRoomChange(roomId) {
    const room = rooms.find((candidate) => candidate.roomId === roomId)
    selectRoomChain(room)
  }

  function sendMessage(event) {
    event.preventDefault()
    const text = chatText.trim()

    if (!text || !activeRoom || !socketRef.current) {
      return
    }

    socketRef.current.emit('chat_message', {
      roomId: activeRoom.roomId,
      text,
    })
    setChatText('')
  }

  async function reviewMessage(id, action) {
    if (!isAdmin || !authToken) {
      return
    }

    await fetch(`${API_URL}/api/moderation/${id}/${action}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    })
    await loadModerationQueue()
  }

  return {
    activeRoom,
    availableMunicipalities,
    availableDistricts,
    availableNeighborhoods,
    selectedMunicipalityId,
    selectedDistrictId,
    selectedRoomId,
    isMadridCity,
    zoneSelectorLabels,
    zoneCoverage,
    messages,
    chatText,
    setChatText,
    socketConnected,
    moderationNotice,
    conductorId,
    moderationQueue: isAdmin ? moderationQueue : [],
    isAdmin,
    setSelectedRoomId,
    handleMunicipalityChange,
    handleDistrictChange,
    handleRoomChange,
    sendMessage,
    reviewMessage,
  }
}
