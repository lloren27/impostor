<template>
  <main class="page page--join">
    <div class="page__content">
      <h1 class="join-title">Te han invitado a una sala</h1>
      <h1 class="page__title">
        Sala:
        {{ roomCode }}
      </h1>
      <section class="card">
        <div class="field">
          <input id="name-join" v-model="nameJoin" type="text" autocomplete="name" placeholder="Introduce tu nombre" @keyup.enter="joinRoom" />
        </div>

        <div v-if="errorMessage" class="error-box">
          {{ errorMessage }}
        </div>
      </section>

      <button class="btn" :disabled="loading" @click="joinRoom">Entrar a la sala</button>

    </div>

    <FullScreenLoader v-if="loading" text="Entrando en la sala..." />
  </main>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import router from '@/router'
import { useGameSocket } from '@/composables/useGameSocket'
import FullScreenLoader from '@/components/ui/FullScreenLoader.vue'
import { BACKEND_URL } from '@/services/backendUrl'

const route = useRoute()
const { socket, onRoomJoined, onError } = useGameSocket()

const roomCode = computed(() => (route.params.roomCode as string).trim().toUpperCase())
const nameJoin = ref('')
const loading = ref(false)
const errorMessage = ref<string | null>(null)

onRoomJoined((payload) => {
  loading.value = false
  router.push({ name: 'lobby', params: { code: payload.roomCode } })
})

onError(() => {
  loading.value = false
})

const joinRoom = async () => {
  errorMessage.value = null

  if (!nameJoin.value.trim()) {
    errorMessage.value = 'Debes introducir tu nombre'
    return
  }

  if (!/^[A-Z0-9]{2,10}$/.test(roomCode.value)) {
    errorMessage.value = 'El código de sala no es válido.'
    return
  }

  loading.value = true

  try {
    const response = await fetch(`${BACKEND_URL}/rooms/${encodeURIComponent(roomCode.value)}`)
    if (!response.ok) {
      errorMessage.value = response.status === 404 ? 'La sala no existe. Revisa el código.' : 'Error conectando con el servidor.'
      return
    }
    const room = await response.json()
    if (!room.exists) {
      errorMessage.value = 'La sala no existe. Revisa el código.'
      return
    }

    let playerToken: string | undefined
    try {
      const saved = JSON.parse(localStorage.getItem('impostor-session') || 'null')
      if (saved?.roomCode?.toUpperCase() === roomCode.value) playerToken = saved.playerToken
    } catch { /* La invitación sigue siendo válida sin sesión previa. */ }

    socket.emit('joinRoom', {
      roomCode: roomCode.value,
      name: nameJoin.value.trim(),
      playerToken,
    })
  } catch {
    errorMessage.value = 'Error conectando con el servidor.'
  } finally {
    if (errorMessage.value) loading.value = false
  }
}
</script>

<style scoped>
.field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 10px;
}

input {
  padding: 10px;
  border-radius: 8px;
  border: 1px solid #1f2937;
  background: rgba(26, 41, 77, 0.9);
  color: #b4dc51;
  padding: 10px 12px;
  min-height: 44px;
  font-size: 1rem;
  font-family:
    'Bitcount Prop Single',
    system-ui,
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    sans-serif;
}

input::placeholder {
  color: #b4dc51;
}

.hint {
  margin-top: 0.75rem;
  font-size: 0.8rem;
  color: #666;
}

.join-title {
  text-align: center;
}

/* Móviles muy pequeños (iPhone SE, 13 mini, etc. - 375px o menos) */
@media (max-width: 375px) {
  .join-title {
    font-size: 1.25rem;
  }

  .page__title {
    font-size: 1.5rem;
  }

  .card {
    padding: 16px 12px;
  }

  input {
    min-height: 40px;
    padding: 8px 10px;
    font-size: 0.9rem;
  }

  .btn {
    min-height: 40px;
    padding: 0.7rem 0.875rem;
    font-size: 0.9rem;
  }

  .error-box {
    padding: 6px 8px;
    font-size: 0.8rem;
  }
}
</style>
